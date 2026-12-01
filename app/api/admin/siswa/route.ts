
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

// GET: AMBIL DATA SISWA DAN KELAS
export async function GET() {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses ditolak" },
        { status: 401 }
      );
    }

    await connectDB();

    const [dataSiswa, dataKelas] = await Promise.all([
      Siswa.find().sort({ createdAt: -1 }).lean(),
      Kelas.find().select("namaKelas tingkat status").lean(),
    ]);

    const siswa = dataSiswa.map((item) => {
      const kelasData = dataKelas.find(
        (k) => String(k._id) === String(item.kelas)
      );

      return {
        ...item,
        kelas: kelasData?.namaKelas || "",
      };
    });

    return NextResponse.json({
      message: "Data berhasil diambil",
      siswa,
      kelas: dataKelas,
    });
  } catch (error) {
    console.error("GET Siswa Error:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data siswa" },
      { status: 500 }
    );
  }
}

// POST: TAMBAH SISWA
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

    const nis = body.nis;
    const nama = body.nama;
    const kelas = body.kelas;
    const jenisKelamin = body.jenisKelamin;
    const status = body.status || "Aktif";

    // VALIDASI DATA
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

    // CARI KELAS BERDASARKAN NAMA
    const kelasData = await Kelas.findOne({
      namaKelas: kelas.trim(),
    });

    if (!kelasData) {
      return NextResponse.json(
        { message: "Kelas tidak ditemukan" },
        { status: 404 }
      );
    }

    // CEK NIS DUPLIKAT
    const existing = await Siswa.findOne({
      nis: nis.trim(),
    });

    if (existing) {
      return NextResponse.json(
        { message: "NIS sudah digunakan" },
        { status: 409 }
      );
    }

    // SIMPAN SISWA
    const newSiswa = await Siswa.create({
      nis: nis.trim(),
      nama: nama.trim(),
      kelas: kelasData._id,
      jenisKelamin,
      status,
    });

    // CATAT AKTIVITAS
    await Aktivitas.create({
      nama: "Manajemen Siswa",
      tindakan: "Tambah",
      deskripsi: `Admin menambahkan siswa ${nama.trim()} ke kelas ${kelasData.namaKelas}.`,
    });

    return NextResponse.json(
      {
        message: "Siswa berhasil ditambahkan",
        siswa: {
          ...newSiswa.toObject(),
          kelas: kelasData.namaKelas,
        },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("POST Siswa Error:", error);

    if (error instanceof mongoose.Error.ValidationError) {
      return NextResponse.json(
        {
          message: "Data siswa tidak valid",
          errors: error.message,
        },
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
        { message: "NIS sudah digunakan" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { message: "Gagal menambahkan siswa" },
      { status: 500 }
    );
  }
}
