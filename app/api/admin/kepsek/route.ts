
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { connectDB } from "@/lib/mongodb";
import { verifyAdminToken } from "@/lib/admin-session";

import Kepsek from "@/models/kepsek";
import Aktivitas from "@/models/aktivitas";

async function checkAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_session")?.value;
  return !!(token && verifyAdminToken(token));
}

// GET: Ambil data Kepsek
export async function GET() {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses hanya untuk Admin" },
        { status: 401 }
      );
    }

    await connectDB();

    const kepsek = await Kepsek.find().sort({ createdAt: -1 }).lean();

    return NextResponse.json({ kepsek });
  } catch (error) {
    console.error("GET Kepsek Error:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data Kepsek" },
      { status: 500 }
    );
  }
}

// POST: Tambah Kepsek
export async function POST(request: Request) {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses hanya untuk Admin" },
        { status: 401 }
      );
    }

    await connectDB();

    const {
      nip,
      nama,
      periodeMulai,
      periodeSelesai,
      status,
    } = await request.json();

    if (
      typeof nip !== "string" ||
      typeof nama !== "string" ||
      !nip.trim() ||
      !nama.trim() ||
      !periodeMulai ||
      !periodeSelesai
    ) {
      return NextResponse.json(
        { message: "Semua data wajib diisi" },
        { status: 400 }
      );
    }

    if (new Date(periodeSelesai) < new Date(periodeMulai)) {
      return NextResponse.json(
        { message: "Periode selesai tidak boleh sebelum periode mulai" },
        { status: 400 }
      );
    }

    const existing = await Kepsek.findOne({
      nip: nip.trim(),
    });

    if (existing) {
      return NextResponse.json(
        { message: "NIP sudah terdaftar" },
        { status: 409 }
      );
    }

    const kepsek = await Kepsek.create({
      nip: nip.trim(),
      nama: nama.trim(),
      periodeMulai,
      periodeSelesai,
      status: status === "Nonaktif" ? "Nonaktif" : "Aktif",
    });

    await Aktivitas.create({
      nama: "Manajemen Kepsek",
      tindakan: "Tambah",
      deskripsi: `Admin menambahkan data Kepala Sekolah ${kepsek.nama}.`,
    });

    return NextResponse.json(
      {
        message: "Data Kepsek berhasil ditambahkan",
        kepsek,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Kepsek Error:", error);

    return NextResponse.json(
      { message: "Gagal menambahkan data Kepsek" },
      { status: 500 }
    );
  }
}
