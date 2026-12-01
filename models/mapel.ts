
import mongoose, { Schema, Document } from "mongoose";

export interface IMapel extends Document {
  kodeMapel: string;
  namaMapel: string;
  status: "Aktif" | "Nonaktif";
}

const MapelSchema = new Schema<IMapel>(
  {
    kodeMapel: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    namaMapel: {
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

const Mapel =
  mongoose.models.Mapel ||
  mongoose.model<IMapel>("Mapel", MapelSchema);

export default Mapel;
