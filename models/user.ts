
import mongoose, { Schema, Document } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: "ADMIN" | "GURU" | "MURID" | "WAKAKURI" | "KEPSEK";
  nip?: string;
  mapel?: mongoose.Types.ObjectId;
  status?: "Aktif" | "Nonaktif";
}

const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      enum: [
        "ADMIN",
        "GURU",
        "MURID",
        "WAKAKURI",
        "KEPSEK",
      ],
      default: "MURID",
    },

    nip: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
    },

    mapel: {
      type: Schema.Types.ObjectId,
      ref: "Mapel",
    },

    status: {
      type: String,
      enum: ["Aktif", "Nonaktif"],
      default: "Aktif",
    },
  },
  {
    timestamps: true,
  }
);

const User =
  mongoose.models.User ||
  mongoose.model<IUser>("User", UserSchema);

export default User;
