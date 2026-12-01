
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { createGuruToken } from "@/lib/guru-session";
import User from "@/models/user";
import bcrypt from "bcryptjs";

const GURU_JASMINE_ID = "6abe8f1d4198343607f8c0bd";

export async function POST(request: Request) {
  try {
    await connectDB();

    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { message: "Email dan password wajib diisi" },
        { status: 400 }
      );
    }

    // Hanya akun Guru Jasmine yang diperbolehkan login
    const user = await User.findOne({
      _id: GURU_JASMINE_ID,
      email: email.trim().toLowerCase(),
      role: "GURU",
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return NextResponse.json(
        { message: "Email atau password salah" },
        { status: 401 }
      );
    }

    if (user.status !== "Aktif") {
      return NextResponse.json(
        { message: "Akun Guru sedang nonaktif" },
        { status: 403 }
      );
    }

    const token = createGuruToken(user._id.toString());

    const response = NextResponse.json({
      message: "Login Guru berhasil",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

    response.cookies.set("guru_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 8,
    });

    return response;
  } catch (error) {
    console.error("Guru Login Error:", error);

    return NextResponse.json(
      { message: "Terjadi kesalahan server" },
      { status: 500 }
    );
  }
}
