
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyAdminToken } from "@/lib/admin-session";

import Kurikulum from "@/models/kurikulum";
import Aktivitas from "@/models/aktivitas";

async function checkAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_session")?.value;
  return !!(token && verifyAdminToken(token));
}

// PATCH: Edit kurikulum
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
        { message: "ID kurikulum tidak valid" },
        { status: 400 }
      );
    }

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

    const duplicate = await Kurikulum.findOne({
      namaKurikulum: {
        $regex: `^${namaKurikulum.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        $options: "i",
      },
      _id: { $ne: id },
    });

    if (duplicate) {
      return NextResponse.json(
        { message: "Nama kurikulum sudah digunakan" },
        { status: 409 }
      );
    }

    const updated = await Kurikulum.findByIdAndUpdate(
      id,
      {
        namaKurikulum: namaKurikulum.trim(),
        berlaku: berlaku.trim(),
        deskripsi: deskripsi.trim(),
        status,
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return NextResponse.json(
        { message: "Kurikulum tidak ditemukan" },
        { status: 404 }
      );
    }

    await Aktivitas.create({
      nama: "Manajemen Kurikulum",
      tindakan: "Edit",
      deskripsi: `Admin memperbarui kurikulum ${updated.namaKurikulum}.`,
    });

    return NextResponse.json({
      message: "Kurikulum berhasil diperbarui",
      kurikulum: updated,
    });
  } catch (error) {
    console.error("PATCH Kurikulum Error:", error);

    return NextResponse.json(
      { message: "Gagal memperbarui kurikulum" },
      { status: 500 }
    );
  }
}

// DELETE: Hapus kurikulum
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
        { message: "ID kurikulum tidak valid" },
        { status: 400 }
      );
    }

    const deleted = await Kurikulum.findByIdAndDelete(id);

    if (!deleted) {
      return NextResponse.json(
        { message: "Kurikulum tidak ditemukan" },
        { status: 404 }
      );
    }

    await Aktivitas.create({
      nama: "Manajemen Kurikulum",
      tindakan: "Hapus",
      deskripsi: `Admin menghapus kurikulum ${deleted.namaKurikulum}.`,
    });

    return NextResponse.json({
      message: "Kurikulum berhasil dihapus",
    });
  } catch (error) {
    console.error("DELETE Kurikulum Error:", error);

    return NextResponse.json(
      { message: "Gagal menghapus kurikulum" },
      { status: 500 }
    );
  }
}
