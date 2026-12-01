
import mongoose, { Schema, Document } from "mongoose";

export interface IKepsek extends Document {
  nip: string;
  nama: string;
  periodeMulai: string;
  periodeSelesai: string;
  status: "Aktif" | "Nonaktif";
}

const KepsekSchema = new Schema<IKepsek>(
  {
    nip: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    nama: {
      type: String,
      required: true,
      trim: true,
    },
    periodeMulai: {
      type: String,
      required: true,
    },
    periodeSelesai: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["Aktif", "Nonaktif"],
      default: "Aktif",
    },
  },
  { timestamps: true }
);

const Kepsek =
  mongoose.models.Kepsek ||
  mongoose.model<IKepsek>("Kepsek", KepsekSchema);

export default Kepsek;
