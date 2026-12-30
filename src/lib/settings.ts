import prisma from '@/lib/db';

const MANUAL_UPI = 'manualUpi';

/** Whether checkout offers manual UPI (an admin approves each payment). On until an admin turns it off. */
export async function isManualUpiOn(): Promise<boolean> {
  const row = await prisma.storeSetting.findUnique({ where: { key: MANUAL_UPI } });
  return row?.value !== 'off';
}

export async function setManualUpi(on: boolean): Promise<void> {
  const value = on ? 'on' : 'off';
  await prisma.storeSetting.upsert({ where: { key: MANUAL_UPI }, update: { value }, create: { key: MANUAL_UPI, value } });
}
