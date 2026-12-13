import React from 'react';
import { getHomeDashboardData } from '@/modules/home/home.service';
import { HomeDashboardClient } from '@/components/home/HomeDashboardClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const initialData = await getHomeDashboardData();
  return <HomeDashboardClient initialData={initialData} />;
}
