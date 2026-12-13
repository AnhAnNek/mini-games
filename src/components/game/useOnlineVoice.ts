'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents, VoiceRegistration, VoiceSignal } from '@/server/ws/events';

type VoiceSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
type VoicePhase = 'off' | 'waiting' | 'connecting' | 'connected' | 'failed';
type VoiceError = 'https' | 'permission' | null;

interface Call {
  id: string;
  peer: RTCPeerConnection;
  candidates: RTCIceCandidateInit[];
  queue: Promise<void>;
}

export function useOnlineVoice(
  socketRef: RefObject<VoiceSocket | null>,
  audioRef: RefObject<HTMLAudioElement | null>,
  gameId: string | null,
  ready: boolean,
) {
  const captureId = useRef(0);
  const captureBusy = useRef(false);
  const [media, setMedia] = useState<{ gameId: string; stream: MediaStream } | null>(null);
  const [requestingMicFor, setRequestingMicFor] = useState<string | null>(null);
  const [micError, setMicError] = useState<VoiceError>(null);
  const [muted, setMuted] = useState(false);
  const [phase, setPhase] = useState<VoicePhase>('off');
  const [playbackBlocked, setPlaybackBlocked] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const stream = media?.gameId === gameId ? media.stream : null;

  useEffect(() => () => {
    captureId.current++;
    captureBusy.current = false;
  }, [gameId]);

  useEffect(() => () => {
    stream?.getTracks().forEach((track) => track.stop());
  }, [stream]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!gameId || !ready || !stream || !socket?.connected) return;
    const registration: VoiceRegistration = { gameId, registrationId: crypto.randomUUID() };
    let call: Call | null = null;
    let disposed = false;
    const player = audioRef.current;

    function endCall() {
      const previous = call;
      call = null;
      previous?.peer.close();
      if (player) player.srcObject = null;
    }

    function fail(active: Call) {
      if (call !== active) return;
      endCall();
      setPhase('failed');
    }

    function send(signal: VoiceSignal) {
      if (socket?.connected && call?.id === signal.callId) socket.emit('voice:signal', signal);
    }

    function enqueue(active: Call, task: () => Promise<void>) {
      active.queue = active.queue.then(async () => {
        if (call === active) await task();
      }).catch(() => fail(active));
    }

    async function describe(active: Call, remote: RTCSessionDescriptionInit) {
      await active.peer.setRemoteDescription(remote);
      while (call === active && active.candidates.length) {
        const candidate = active.candidates.shift();
        if (candidate) await active.peer.addIceCandidate(candidate).catch(() => undefined);
      }
    }

    function onStart(event: Parameters<ServerToClientEvents['voice:start']>[0]) {
      if (event.gameId !== gameId || event.registrationId !== registration.registrationId
        || call?.id === event.callId || !stream || !gameId) return;
      endCall();
      setPlaybackBlocked(false);
      setPhase('connecting');

      if (typeof RTCPeerConnection === 'undefined') {
        setPhase('failed');
        return;
      }
      const peer = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
      const active: Call = { id: event.callId, peer, candidates: [], queue: Promise.resolve() };
      call = active;
      for (const track of stream.getAudioTracks()) peer.addTrack(track, stream);

      peer.ontrack = ({ streams, track }) => {
        if (call === active && player) {
          player.srcObject = streams[0] ?? new MediaStream([track]);
          void player.play().catch(() => {
            if (call === active) setPlaybackBlocked(true);
          });
        }
      };
      peer.onconnectionstatechange = () => {
        if (call !== active) return;
        if (peer.connectionState === 'connected') setPhase('connected');
        else if (peer.connectionState === 'failed') fail(active);
        else if (peer.connectionState === 'disconnected') setPhase('connecting');
      };
      peer.onicecandidate = ({ candidate }) => {
        if (!candidate) return;
        send({
          gameId, callId: active.id, kind: 'ice-candidate',
          data: {
            candidate: candidate.candidate,
            sdpMid: candidate.sdpMid,
            sdpMLineIndex: candidate.sdpMLineIndex,
            usernameFragment: candidate.usernameFragment,
          },
        });
      };

      if (event.initiator) {
        enqueue(active, async () => {
          const offer = await peer.createOffer();
          await peer.setLocalDescription(offer);
          if (offer.sdp) send({ gameId, callId: active.id, kind: 'offer', data: { type: 'offer', sdp: offer.sdp } });
        });
      }
    }

    function onSignal(signal: VoiceSignal) {
      const active = call;
      if (!active || signal.gameId !== gameId || signal.callId !== active.id) return;
      enqueue(active, async () => {
        if (signal.kind === 'ice-candidate') {
          if (active.peer.remoteDescription) await active.peer.addIceCandidate(signal.data).catch(() => undefined);
          else if (active.candidates.length < 64) active.candidates.push(signal.data);
          return;
        }

        await describe(active, signal.data);
        if (signal.kind === 'offer' && call === active) {
          const answer = await active.peer.createAnswer();
          await active.peer.setLocalDescription(answer);
          if (answer.sdp) send({ gameId: signal.gameId, callId: active.id, kind: 'answer', data: { type: 'answer', sdp: answer.sdp } });
        }
      });
    }

    const onPeerLeft: ServerToClientEvents['voice:peer-left'] = (event) => {
      if (event.gameId !== gameId || call?.id !== event.callId) return;
      endCall();
      setPlaybackBlocked(false);
      setPhase('waiting');
    };

    const onError: ServerToClientEvents['voice:error'] = (event) => {
      if (event.gameId !== gameId || event.registrationId !== registration.registrationId) return;
      endCall();
      setPlaybackBlocked(false);
      setPhase('failed');
    };

    socket.on('voice:start', onStart);
    socket.on('voice:signal', onSignal);
    socket.on('voice:peer-left', onPeerLeft);
    socket.on('voice:error', onError);
    // Skip a stale registration when React immediately cleans up this effect.
    const timer = window.setTimeout(() => {
      if (!disposed && socket.connected) {
        setPhase('waiting');
        setPlaybackBlocked(false);
        socket.emit('voice:ready', registration);
      }
    }, 0);

    return () => {
      disposed = true;
      window.clearTimeout(timer);
      socket.off('voice:start', onStart);
      socket.off('voice:signal', onSignal);
      socket.off('voice:peer-left', onPeerLeft);
      socket.off('voice:error', onError);
      if (socket.connected) socket.emit('voice:leave', registration);
      endCall();
    };
  }, [socketRef, audioRef, gameId, ready, stream, attempt]);

  async function enableVoice() {
    if (!gameId || !ready || captureBusy.current) return;
    if (!window.isSecureContext) {
      setMicError('https');
      return;
    }

    captureBusy.current = true;
    const capture = ++captureId.current;
    setRequestingMicFor(gameId);
    setMicError(null);
    try {
      const acquired = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (capture !== captureId.current) {
        acquired.getTracks().forEach((track) => track.stop());
        return;
      }
      setPhase('waiting');
      setMuted(false);
      setMedia({ gameId, stream: acquired });
    } catch {
      if (capture === captureId.current) setMicError('permission');
    } finally {
      if (capture === captureId.current) {
        setRequestingMicFor(null);
        captureBusy.current = false;
      }
    }
  }

  function toggleMic() {
    if (!stream) {
      void enableVoice();
      return;
    }
    const next = !muted;
    stream.getAudioTracks().forEach((track) => { track.enabled = !next; });
    setMuted(next);
  }

  return {
    enabled: Boolean(stream),
    muted,
    micError,
    permissionPending: gameId !== null && requestingMicFor === gameId,
    phase: (stream ? (ready ? phase : 'waiting') : 'off') as VoicePhase,
    playbackBlocked: ready && playbackBlocked,
    toggleMic,
    retry: () => {
      setPhase('waiting');
      setAttempt((previous) => previous + 1);
    },
    resumePlayback: () => void audioRef.current?.play().then(() => setPlaybackBlocked(false)).catch(() => setPlaybackBlocked(true)),
  };
}

