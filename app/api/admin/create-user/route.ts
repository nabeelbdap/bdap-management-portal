import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { error: 'Server configuration is missing.' },
        { status: 500 }
      );
    }

    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace(/^Bearer\s+/i, '').trim();

    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required. Please login again.' },
        { status: 401 }
      );
    }

    const adminClient = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    // Verify logged-in user
    const {
      data: authData,
      error: authError
    } = await adminClient.auth.getUser(token);

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: 'Invalid session. Please logout and login again.' },
        { status: 401 }
      );
    }

    // Check admin profile
    const {
      data: profile,
      error: profileError
    } = await adminClient
      .from('profiles')
      .select('role, is_active')
      .eq('id', authData.user.id)
      .maybeSingle();

    if (profileError) {
      return NextResponse.json(
        { error: `Profile lookup failed: ${profileError.message}` },
        { status: 500 }
      );
    }

    if (
      !profile ||
      String(profile.role).trim().toLowerCase() !== 'admin' ||
      profile.is_active !== true
    ) {
      return NextResponse.json(
        {
          error: 'Admin verification failed.',
          profileFound: !!profile,
          role: profile?.role ?? null,
          isActive: profile?.is_active ?? null
        },
        { status: 403 }
      );
    }

    // Read submitted form
    const body = await request.json();

    const fullName = String(body.full_name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const role = String(body.role || '').trim().toLowerCase();

    if (!fullName || !email || password.length < 8) {
      return NextResponse.json(
        { error: 'Please enter all details. Password must be at least 8 characters.' },
        { status: 400 }
      );
    }

    if (!['manager', 'volunteer', 'viewer'].includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role selected.' },
        { status: 400 }
      );
    }

    // Create authentication account
    const {
      data: newUser,
      error: createError
    } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName
      }
    });

    if (createError || !newUser.user) {
      return NextResponse.json(
        { error: createError?.message || 'Could not create account.' },
        { status: 400 }
      );
    }

    // Create or update profile
    const {
      error: saveProfileError
    } = await adminClient
      .from('profiles')
      .upsert(
        {
          id: newUser.user.id,
          full_name: fullName,
          role: role,
          is_active: true
        },
        { onConflict: 'id' }
      );

    if (saveProfileError) {
      await adminClient.auth.admin.deleteUser(newUser.user.id);

      return NextResponse.json(
        { error: `Profile creation failed: ${saveProfileError.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'User created successfully!'
    });

  } catch (error) {
    console.error('Create user error:', error);

    return NextResponse.json(
      { error: 'Something went wrong while creating the user.' },
      { status: 500 }
    );
  }
}
