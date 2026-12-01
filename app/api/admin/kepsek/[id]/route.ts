
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyAdminToken } from "@/lib/admin-session";

import Kepsek from "@/models/kepsek";
import Aktivitas from "@/models/aktivitas";

async function checkAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_session")?.value;
  return !!(token && verifyAdminToken(token));
}

// PATCH: Edit Kepsek
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses hanya untuk Admin" },
        { status: 401 }
      );
    }

    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "ID Kepsek tidak valid" },
        { status: 400 }
      );
    }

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

    if (!["Aktif", "Nonaktif"].includes(status)) {
      return NextResponse.json(
        { message: "Status tidak valid" },
        { status: 400 }
      );
    }

    if (new Date(periodeSelesai) < new Date(periodeMulai)) {
      return NextResponse.json(
        { message: "Periode selesai tidak boleh sebelum periode mulai" },
        { status: 400 }
      );
    }

    const duplicate = await Kepsek.findOne({
      nip: nip.trim(),
      _id: { $ne: id },
    });

    if (duplicate) {
      return NextResponse.json(
        { message: "NIP sudah digunakan" },
        { status: 409 }
      );
    }

    const updated = await Kepsek.findByIdAndUpdate(
      id,
      {
        nip: nip.trim(),
        nama: nama.trim(),
        periodeMulai,
        periodeSelesai,
        status,
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return NextResponse.json(
        { message: "Data Kepsek tidak ditemukan" },
        { status: 404 }
      );
    }

    await Aktivitas.create({
      nama: "Manajemen Kepsek",
      tindakan: "Edit",
      deskripsi: `Admin memperbarui data Kepala Sekolah ${updated.nama}.`,
    });

    return NextResponse.json({
      message: "Data Kepsek berhasil diperbarui",
      kepsek: updated,
    });
  } catch (error) {
    console.error("PATCH Kepsek Error:", error);

    return NextResponse.json(
      { message: "Gagal memperbarui data Kepsek" },
      { status: 500 }
    );
  }
}

// DELETE: Hapus Kepsek
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses hanya untuk Admin" },
        { status: 401 }
      );
    }

    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "ID Kepsek tidak valid" },
        { status: 400 }
      );
    }

    const deleted = await Kepsek.findByIdAndDelete(id);

    if (!deleted) {
      return NextResponse.json(
        { message: "Data Kepsek tidak ditemukan" },
        { status: 404 }
      );
    }

    await Aktivitas.create({
      nama: "Manajemen Kepsek",
      tindakan: "Hapus",
      deskripsi: `Admin menghapus data Kepala Sekolah ${deleted.nama}.`,
    });

    return NextResponse.json({
      message: "Data Kepsek berhasil dihapus",
    });
  } catch (error) {
    console.error("DELETE Kepsek Error:", error);

    return NextResponse.json(
      { message: "Gagal menghapus data Kepsek" },
      { status: 500 }
    );
  }
}
