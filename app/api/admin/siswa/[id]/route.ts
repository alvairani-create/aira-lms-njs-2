
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyAdminToken } from "@/lib/admin-session";

import Siswa from "@/models/siswa";
import Kelas from "@/models/kelas";
import Aktivitas from "@/models/aktivitas";

export const runtime = "nodejs";

async function checkAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_session")?.value;

  return !!(token && verifyAdminToken(token));
}

// PUT: EDIT SISWA
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses ditolak" },
        { status: 401 }
      );
    }

    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "ID siswa tidak valid" },
        { status: 400 }
      );
    }

    const body = await request.json();

    const { nis, nama, kelas, jenisKelamin, status } = body;

    if (
      typeof nis !== "string" ||
      !nis.trim() ||
      typeof nama !== "string" ||
      !nama.trim() ||
      typeof kelas !== "string" ||
      !kelas.trim() ||
      typeof jenisKelamin !== "string"
    ) {
      return NextResponse.json(
        { message: "Semua data wajib diisi" },
        { status: 400 }
      );
    }

    if (!["Laki-laki", "Perempuan"].includes(jenisKelamin)) {
      return NextResponse.json(
        { message: "Jenis kelamin tidak valid" },
        { status: 400 }
      );
    }

    if (!["Aktif", "Nonaktif"].includes(status)) {
      return NextResponse.json(
        { message: "Status tidak valid" },
        { status: 400 }
      );
    }

    const siswa = await Siswa.findById(id);

    if (!siswa) {
      return NextResponse.json(
        { message: "Siswa tidak ditemukan" },
        { status: 404 }
      );
    }

    const kelasData = await Kelas.findOne({
      namaKelas: kelas.trim(),
    });

    if (!kelasData) {
      return NextResponse.json(
        { message: "Kelas tidak ditemukan" },
        { status: 404 }
      );
    }

    const nisDuplikat = await Siswa.findOne({
      nis: nis.trim(),
      _id: { $ne: id },
    });

    if (nisDuplikat) {
      return NextResponse.json(
        { message: "NIS sudah digunakan" },
        { status: 409 }
      );
    }

    // UPDATE DATA SISWA
    siswa.nis = nis.trim();
    siswa.nama = nama.trim();
    siswa.kelas = kelasData._id;
    siswa.jenisKelamin = jenisKelamin;
    siswa.status = status;

    await siswa.save();

    // CATAT AKTIVITAS EDIT
    await Aktivitas.create({
      nama: "Manajemen Siswa",
      tindakan: "Edit",
      deskripsi: `Admin memperbarui data siswa ${siswa.nama}.`,
    });

    return NextResponse.json({
      message: "Data siswa berhasil diperbarui",
      siswa: {
        ...siswa.toObject(),
        kelas: kelasData.namaKelas,
      },
    });
  } catch (error) {
    console.error("PUT Siswa Error:", error);

    return NextResponse.json(
      { message: "Gagal memperbarui data siswa" },
      { status: 500 }
    );
  }
}

// DELETE: HAPUS SISWA
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses ditolak" },
        { status: 401 }
      );
    }

    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "ID siswa tidak valid" },
        { status: 400 }
      );
    }

    const siswa = await Siswa.findByIdAndDelete(id);

    if (!siswa) {
      return NextResponse.json(
        { message: "Siswa tidak ditemukan" },
        { status: 404 }
      );
    }

    // CATAT AKTIVITAS HAPUS
    await Aktivitas.create({
      nama: "Manajemen Siswa",
      tindakan: "Hapus",
      deskripsi: `Admin menghapus siswa ${siswa.nama}.`,
    });

    return NextResponse.json({
      message: "Siswa berhasil dihapus",
    });
  } catch (error) {
    console.error("DELETE Siswa Error:", error);

    return NextResponse.json(
      { message: "Gagal menghapus data siswa" },
      { status: 500 }
    );
  }
}
