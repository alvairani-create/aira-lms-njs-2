
import mongoose, { Schema, Document } from "mongoose";

export interface IAktivitas extends Document {
  nama: string;
  tindakan: "Tambah" | "Edit" | "Hapus";
  deskripsi: string;
  createdAt: Date;
}

const AktivitasSchema = new Schema<IAktivitas>(
  {
    nama: {
      type: String,
      required: true,
      trim: true,
    },
    tindakan: {
      type: String,
      enum: ["Tambah", "Edit", "Hapus"],
      required: true,
    },
    deskripsi: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);

const Aktivitas =
  mongoose.models.Aktivitas ||
  mongoose.model<IAktivitas>("Aktivitas", AktivitasSchema);

export default Aktivitas;
