import mongoose, { Schema, Document } from "mongoose";

export interface IUserDocument extends Document {
  email: string;
  passwordHash?: string;
  googleId?: string;
  name?: string;
  picture?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IApplicationDocument extends Document {
  userId: mongoose.Types.ObjectId;
  jobDescription: string;
  originalCvFileName: string;
  originalCvText: string;
  tailoredCvText: string;
  coverLetterText: string;
  fitScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  createdAt: Date;
}

const UserSchema = new Schema<IUserDocument>(
  {
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: false },
    googleId: { type: String, required: false },
    name: { type: String, required: false },
    picture: { type: String, required: false },
  },
  { timestamps: true }
);

const ApplicationSchema = new Schema<IApplicationDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    jobDescription: { type: String, required: true },
    originalCvFileName: { type: String, required: true },
    originalCvText: { type: String, required: true },
    tailoredCvText: { type: String, required: true },
    coverLetterText: { type: String, required: true },
    fitScore: { type: Number, default: 0 },
    matchedSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const UserModel = mongoose.models.User || mongoose.model<IUserDocument>("User", UserSchema);
export const ApplicationModel = mongoose.models.Application || mongoose.model<IApplicationDocument>("Application", ApplicationSchema);
