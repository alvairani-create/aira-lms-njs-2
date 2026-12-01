
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { connectDB } from "@/lib/mongodb";
import { verifyAdminToken } from "@/lib/admin-session";

import Kurikulum from "@/models/kurikulum";
import Aktivitas from "@/models/aktivitas";

async function checkAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_session")?.value;
  return !!(token && verifyAdminToken(token));
}

// GET: Ambil data kurikulum
export async function GET() {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses hanya untuk Admin" },
        { status: 401 }
      );
    }

    await connectDB();

    const kurikulum = await Kurikulum.find()
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ kurikulum });
  } catch (error) {
    console.error("GET Kurikulum Error:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data kurikulum" },
      { status: 500 }
    );
  }
}

// POST: Tambah kurikulum
export async function POST(request: Request) {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses hanya untuk Admin" },
        { status: 401 }
      );
    }

    await connectDB();

    const { namaKurikulum, berlaku, deskripsi, status } =
      await request.json();

    if (
      typeof namaKurikulum !== "string" ||
      typeof berlaku !== "string" ||
      typeof deskripsi !== "string" ||
      !namaKurikulum.trim() ||
      !berlaku.trim() ||
      !deskripsi.trim()
    ) {
      return NextResponse.json(
        { message: "Semua data wajib diisi" },
        { status: 400 }
      );
    }

    if (!["Aktif", "Nonaktif"].includes(status)) {
      return NextResponse.json(
        { message: "Status kurikulum tidak valid" },
        { status: 400 }
      );
    }

    const existing = await Kurikulum.findOne({
      namaKurikulum: {
        $regex: `^${namaKurikulum.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        $options: "i",
      },
    });

    if (existing) {
      return NextResponse.json(
        { message: "Nama kurikulum sudah terdaftar" },
        { status: 409 }
      );
    }

    const kurikulum = await Kurikulum.create({
      namaKurikulum: namaKurikulum.trim(),
      berlaku: berlaku.trim(),
      deskripsi: deskripsi.trim(),
      status,
    });

    await Aktivitas.create({
      nama: "Manajemen Kurikulum",
      tindakan: "Tambah",
      deskripsi: `Admin menambahkan kurikulum ${kurikulum.namaKurikulum}.`,
    });

    return NextResponse.json(
      {
        message: "Kurikulum berhasil ditambahkan",
        kurikulum,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Kurikulum Error:", error);

    return NextResponse.json(
      { message: "Gagal menambahkan kurikulum" },
      { status: 500 }
    );
  }
}
