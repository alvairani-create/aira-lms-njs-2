
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyAdminToken } from "@/lib/admin-session";

import Kelas from "@/models/kelas";
import User from "@/models/user";
import Aktivitas from "@/models/aktivitas";

export const runtime = "nodejs";

type Context = {
  params: Promise<{ id: string }>;
};

async function checkAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_session")?.value;

  return !!(token && verifyAdminToken(token));
}

// EDIT KELAS
export async function PATCH(request: Request, context: Context) {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses ditolak" },
        { status: 401 }
      );
    }

    await connectDB();

    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "ID kelas tidak valid" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { namaKelas, tingkat, waliKelas } = body;

    if (
      typeof namaKelas !== "string" ||
      !namaKelas.trim() ||
      typeof tingkat !== "string" ||
      !tingkat.trim() ||
      !waliKelas
    ) {
      return NextResponse.json(
        { message: "Semua data wajib diisi" },
        { status: 400 }
      );
    }

    const existingKelas = await Kelas.findById(id);

    if (!existingKelas) {
      return NextResponse.json(
        { message: "Kelas tidak ditemukan" },
        { status: 404 }
      );
    }

    let status = existingKelas.status;

    if (body.status !== undefined) {
      if (typeof body.status !== "string") {
        return NextResponse.json(
          { message: "Format status tidak valid" },
          { status: 400 }
        );
      }

      const normalizedStatus = body.status.trim().toLowerCase();

      if (normalizedStatus === "aktif") {
        status = "Aktif";
      } else if (normalizedStatus === "nonaktif") {
        status = "Nonaktif";
      } else {
        return NextResponse.json(
          { message: "Status harus Aktif atau Nonaktif" },
          { status: 400 }
        );
      }
    }

    if (!mongoose.Types.ObjectId.isValid(waliKelas)) {
      return NextResponse.json(
        { message: "ID wali kelas tidak valid" },
        { status: 400 }
      );
    }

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

    const duplicate = await Kelas.findOne({
      namaKelas: namaKelas.trim(),
      _id: { $ne: id },
    });

    if (duplicate) {
      return NextResponse.json(
        { message: "Nama kelas sudah digunakan" },
        { status: 409 }
      );
    }

    const updated = await Kelas.findByIdAndUpdate(
      id,
      {
        namaKelas: namaKelas.trim(),
        tingkat: tingkat.trim(),
        waliKelas,
        status,
      },
      {
        new: true,
        runValidators: true,
      }
    ).populate("waliKelas", "name email");

    if (!updated) {
      return NextResponse.json(
        { message: "Kelas tidak ditemukan" },
        { status: 404 }
      );
    }

    await Aktivitas.create({
      nama: "Manajemen Kelas",
      tindakan: "Edit",
      deskripsi: `Admin memperbarui data kelas ${updated.namaKelas}.`,
    });

    return NextResponse.json({
      message: "Kelas berhasil diperbarui",
      kelas: updated,
    });

  } catch (error) {
    console.error("PATCH Kelas:", error);

    return NextResponse.json(
      { message: "Gagal memperbarui kelas" },
      { status: 500 }
    );
  }
}

// HAPUS KELAS
export async function DELETE(
  request: Request,
  context: Context
) {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses ditolak" },
        { status: 401 }
      );
    }

    await connectDB();

    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "ID kelas tidak valid" },
        { status: 400 }
      );
    }

    const deleted = await Kelas.findByIdAndDelete(id);

    if (!deleted) {
      return NextResponse.json(
        { message: "Kelas tidak ditemukan" },
        { status: 404 }
      );
    }

    await Aktivitas.create({
      nama: "Manajemen Kelas",
      tindakan: "Hapus",
      deskripsi: `Admin menghapus kelas ${deleted.namaKelas}.`,
    });

    return NextResponse.json({
      message: "Kelas berhasil dihapus",
    });

  } catch (error) {
    console.error("DELETE Kelas:", error);

    return NextResponse.json(
      { message: "Gagal menghapus kelas" },
      { status: 500 }
    );
  }
}
