
import mongoose, { Schema, Document } from "mongoose";

export interface IKurikulum extends Document {
  namaKurikulum: string;
  berlaku: string;
  deskripsi: string;
  status: "Aktif" | "Nonaktif";
}

const KurikulumSchema = new Schema<IKurikulum>(
  {
    namaKurikulum: {
      type: String,
      required: true,
      trim: true,
    },
    berlaku: {
      type: String,
      required: true,
      trim: true,
    },
    deskripsi: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["Aktif", "Nonaktif"],
      default: "Aktif",
    },
  },
  { timestamps: true }
);

const Kurikulum =
  mongoose.models.Kurikulum ||
  mongoose.model<IKurikulum>("Kurikulum", KurikulumSchema);

export default Kurikulum;
