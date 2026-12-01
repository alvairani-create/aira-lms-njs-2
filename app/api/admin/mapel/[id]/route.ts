
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { verifyAdminToken } from "@/lib/admin-session";

import Mapel from "@/models/mapel";
import User from "@/models/user";
import Aktivitas from "@/models/aktivitas";

async function checkAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_session")?.value;
  return !!(token && verifyAdminToken(token));
}

// PATCH: Edit mapel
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
        { message: "ID mapel tidak valid" },
        { status: 400 }
      );
    }

    const { kodeMapel, namaMapel, status } = await request.json();

    if (
      typeof kodeMapel !== "string" ||
      typeof namaMapel !== "string" ||
      !kodeMapel.trim() ||
      !namaMapel.trim()
    ) {
      return NextResponse.json(
        { message: "Kode mapel dan nama mapel wajib diisi" },
        { status: 400 }
      );
    }

    if (!["Aktif", "Nonaktif"].includes(status)) {
      return NextResponse.json(
        { message: "Status mapel tidak valid" },
        { status: 400 }
      );
    }

    const kode = kodeMapel.trim().toUpperCase();

    const duplicate = await Mapel.findOne({
      kodeMapel: kode,
      _id: { $ne: id },
    });

    if (duplicate) {
      return NextResponse.json(
        { message: "Kode mapel sudah digunakan" },
        { status: 409 }
      );
    }

    const updated = await Mapel.findByIdAndUpdate(
      id,
      {
        kodeMapel: kode,
        namaMapel: namaMapel.trim(),
        status,
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return NextResponse.json(
        { message: "Mapel tidak ditemukan" },
        { status: 404 }
      );
    }

    await Aktivitas.create({
      nama: "Manajemen Mapel",
      tindakan: "Edit",
      deskripsi: `Admin memperbarui mata pelajaran ${updated.namaMapel} (${updated.kodeMapel}).`,
    });

    return NextResponse.json({
      message: "Mapel berhasil diperbarui",
      mapel: updated,
    });
  } catch (error) {
    console.error("PATCH Mapel Error:", error);

    return NextResponse.json(
      { message: "Gagal memperbarui mapel" },
      { status: 500 }
    );
  }
}

// DELETE: Hapus mapel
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
        { message: "ID mapel tidak valid" },
        { status: 400 }
      );
    }

    const mapel = await Mapel.findById(id);

    if (!mapel) {
      return NextResponse.json(
        { message: "Mapel tidak ditemukan" },
        { status: 404 }
      );
    }

    const jumlahGuru = await User.countDocuments({
      role: "GURU",
      mapel: mapel._id,
    });

    if (jumlahGuru > 0) {
      return NextResponse.json(
        {
          message: `Mapel tidak bisa dihapus karena masih digunakan oleh ${jumlahGuru} Guru. Ubah statusnya menjadi Nonaktif jika tidak digunakan lagi.`,
        },
        { status: 400 }
      );
    }

    await Mapel.findByIdAndDelete(id);

    await Aktivitas.create({
      nama: "Manajemen Mapel",
      tindakan: "Hapus",
      deskripsi: `Admin menghapus mata pelajaran ${mapel.namaMapel} (${mapel.kodeMapel}).`,
    });

    return NextResponse.json({
      message: "Mapel berhasil dihapus",
    });
  } catch (error) {
    console.error("DELETE Mapel Error:", error);

    return NextResponse.json(
      { message: "Gagal menghapus mapel" },
      { status: 500 }
    );
  }
}
