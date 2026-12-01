import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import BusinessSettings from '@/models/BusinessSettings';
import { requireAuth } from '@/lib/session';
import { BusinessSettingsSchema } from '@/lib/validations';
import { getLocalSettings, saveLocalSettings } from '@/lib/localStore';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await connectDB();
    let settings = await BusinessSettings.findOne({});
    if (!settings) {
      settings = await BusinessSettings.create({
        businessName: 'Nupur Bagchi Saha (Sholapith)',
        proprietorName: 'Nupur Bagchi Saha',
        phone: '+91 9775600370',
        address: 'Kolkata, West Bengal – 700005, India',
      });
    }
    return NextResponse.json({ success: true, data: settings });
  } catch (error) {
    console.warn('MongoDB error, loading local settings:', error);
    const local = await getLocalSettings();
    return NextResponse.json({ success: true, data: local });
  }
}

export async function PUT(req: NextRequest) {
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const body = await req.json();
    const validated = BusinessSettingsSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { success: false, error: validated.error.flatten() },
        { status: 400 }
      );
    }

    try {
      await connectDB();
      let settings = await BusinessSettings.findOne({});
      if (!settings) {
        settings = await BusinessSettings.create(validated.data);
      } else {
        Object.assign(settings, validated.data);
        await settings.save();
      }
      return NextResponse.json({ success: true, data: settings });
    } catch {
      const local = await saveLocalSettings(validated.data);
      return NextResponse.json({ success: true, data: local });
    }
  } catch (error) {
    console.error('PUT /api/settings error:', error);
    return NextResponse.json({ success: false, error: 'Failed to update settings' }, { status: 500 });
  }
}
