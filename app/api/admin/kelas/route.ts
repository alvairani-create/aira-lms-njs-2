
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyAdminToken } from "@/lib/admin-session";

import Kelas from "@/models/kelas";
import User from "@/models/user";
import Aktivitas from "@/models/aktivitas";

export const runtime = "nodejs";

// CEK SESSION ADMIN
async function checkAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_session")?.value;

  return !!(token && verifyAdminToken(token));
}

// GET: AMBIL DATA KELAS DAN GURU
export async function GET() {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses ditolak" },
        { status: 401 }
      );
    }

    await connectDB();

    const [kelas, guru] = await Promise.all([
      Kelas.find()
        .populate("waliKelas", "name email")
        .sort({ createdAt: -1 })
        .lean(),

      User.find({ role: "GURU" })
        .select("name email")
        .sort({ name: 1 })
        .lean(),
    ]);

    return NextResponse.json({
      message: "Data berhasil diambil",
      kelas,
      guru,
    });
  } catch (error) {
    console.error("GET Kelas Error:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data kelas" },
      { status: 500 }
    );
  }
}

// POST: TAMBAH KELAS
export async function POST(request: Request) {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses ditolak" },
        { status: 401 }
      );
    }

    await connectDB();

    const body = await request.json();

    const namaKelas = body.namaKelas;
    const tingkat = body.tingkat;
    const waliKelas = body.waliKelas;
    const status = body.status ?? "Aktif";

    // VALIDASI INPUT
    if (
      typeof namaKelas !== "string" ||
      !namaKelas.trim() ||
      typeof tingkat !== "string" ||
      !tingkat.trim() ||
      !waliKelas
    ) {
      return NextResponse.json(
        {
          message:
            "Nama kelas, tingkat, dan wali kelas wajib diisi",
        },
        { status: 400 }
      );
    }

    // VALIDASI STATUS
    if (!["Aktif", "Nonaktif"].includes(status)) {
      return NextResponse.json(
        { message: "Status harus Aktif atau Nonaktif" },
        { status: 400 }
      );
    }

    // VALIDASI ID GURU
    if (!mongoose.Types.ObjectId.isValid(waliKelas)) {
      return NextResponse.json(
        { message: "ID wali kelas tidak valid" },
        { status: 400 }
      );
    }

    // PASTIKAN GURU TERDAFTAR DI MONGODB
    const guru = await User.findOne({
      _id: waliKelas,
      role: "GURU",
    });

    if (!guru) {
      return NextResponse.json(
        { message: "Wali kelas tidak ditemukan" },
        { status: 400 }
      );
    }

    // CEK NAMA KELAS DUPLIKAT
    const namaBersih = namaKelas.trim();

    const existing = await Kelas.findOne({
      namaKelas: {
        $regex: `^${namaBersih.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        $options: "i",
      },
    });

    if (existing) {
      return NextResponse.json(
        { message: "Nama kelas sudah digunakan" },
        { status: 409 }
      );
    }

    // SIMPAN KE MONGODB
    const newKelas = await Kelas.create({
      namaKelas: namaBersih,
      tingkat: tingkat.trim(),
      waliKelas: guru._id,
      status,
    });

    // CATAT AKTIVITAS TAMBAH KELAS
    await Aktivitas.create({
      nama: "Manajemen Kelas",
      tindakan: "Tambah",
      deskripsi: `Admin menambahkan kelas ${namaBersih} dengan wali kelas ${guru.name}.`,
    });

    const populatedKelas = await Kelas.findById(newKelas._id)
      .populate("waliKelas", "name email")
      .lean();

    return NextResponse.json(
      {
        message: "Kelas berhasil ditambahkan",
        kelas: populatedKelas,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("POST Kelas Error:", error);

    if (error instanceof mongoose.Error.ValidationError) {
      return NextResponse.json(
        { message: "Data kelas tidak valid" },
        { status: 400 }
      );
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return NextResponse.json(
        { message: "Nama kelas sudah digunakan" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { message: "Gagal menambahkan kelas" },
      { status: 500 }
    );
  }
}
