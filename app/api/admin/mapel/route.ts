
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/mongodb";
import { verifyAdminToken } from "@/lib/admin-session";
import Mapel from "@/models/mapel";
import User from "@/models/user";

async function checkAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_session")?.value;
  return !!(token && verifyAdminToken(token));
}

// GET: Ambil data mapel dari MongoDB
export async function GET() {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses hanya untuk Admin" },
        { status: 401 }
      );
    }

    await connectDB();

    const mapel = await Mapel.find().sort({ createdAt: -1 }).lean();

    const data = await Promise.all(
      mapel.map(async (item) => {
        const jumlahGuru = await User.countDocuments({
          role: "GURU",
          mapel: item._id,
        });

        return {
          ...item,
          _id: item._id.toString(),
          jumlahGuru,
        };
      })
    );

    return NextResponse.json({ mapel: data });
  } catch (error) {
    console.error("GET Mapel Error:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data mapel" },
      { status: 500 }
    );
  }
}

// POST: Tambah mapel
export async function POST(request: Request) {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { message: "Akses hanya untuk Admin" },
        { status: 401 }
      );
    }

    await connectDB();

    const { kodeMapel, namaMapel, status } = await request.json();

    if (!kodeMapel?.trim() || !namaMapel?.trim()) {
      return NextResponse.json(
        { message: "Kode mapel dan nama mapel wajib diisi" },
        { status: 400 }
      );
    }

    const kode = kodeMapel.trim().toUpperCase();

    const existing = await Mapel.findOne({ kodeMapel: kode });

    if (existing) {
      return NextResponse.json(
        { message: "Kode mapel sudah digunakan" },
        { status: 409 }
      );
    }

    const mapel = await Mapel.create({
      kodeMapel: kode,
      namaMapel: namaMapel.trim(),
      status: status === "Nonaktif" ? "Nonaktif" : "Aktif",
    });

    return NextResponse.json(
      {
        message: "Mapel berhasil ditambahkan",
        mapel,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Mapel Error:", error);

    return NextResponse.json(
      { message: "Gagal menambahkan mapel" },
      { status: 500 }
    );
  }
}
