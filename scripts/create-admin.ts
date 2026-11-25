
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import User from "../models/user";

dotenv.config({ path: ".env.local" });

async function updateAdmin() {
  try {
    const MONGODB_URI = process.env.MONGODB_URI;

    if (!MONGODB_URI) {
      throw new Error("MONGODB_URI belum tersedia!");
    }

    await mongoose.connect(MONGODB_URI);

    const oldEmail = "admin@lmsaira.com";
    const newEmail = "admin@gmail.com";
    const newPassword = "admin123";

    const admin = await User.findOne({
      email: oldEmail,
      role: "ADMIN",
    });

    if (!admin) {
      throw new Error("Admin lama tidak ditemukan!");
    }

    const emailExists = await User.findOne({
      email: newEmail,
    });

    if (emailExists && emailExists._id.toString() !== admin._id.toString()) {
      throw new Error("Email baru sudah digunakan akun lain!");
    }

    admin.name = "Administrator LMS-AIRA";
    admin.email = newEmail;
    admin.password = await bcrypt.hash(newPassword, 12);
    admin.role = "ADMIN";

    await admin.save();

    console.log("Akun admin berhasil diperbarui!");
    console.log("Email:", newEmail);

  } catch (error) {
    console.error("Gagal memperbarui admin:", error);
  } finally {
    await mongoose.disconnect();
  }
}

updateAdmin();
