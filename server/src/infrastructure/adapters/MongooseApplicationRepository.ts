import { Application } from "../../domain/entities.js";
import { IApplicationRepository } from "../../domain/ports.js";
import { ApplicationModel, IApplicationDocument } from "../database/schemas.js";
import mongoose from "mongoose";

function mapToDomain(doc: IApplicationDocument): Application {
  return new Application(
    doc._id.toString(),
    doc.userId.toString(),
    doc.jobDescription,
    doc.originalCvFileName,
    doc.originalCvText,
    doc.tailoredCvText,
    doc.coverLetterText,
    doc.fitScore,
    doc.matchedSkills,
    doc.missingSkills,
    doc.createdAt
  );
}

export class MongooseApplicationRepository implements IApplicationRepository {
  async findById(id: string): Promise<Application | null> {
    const doc = await ApplicationModel.findById(id);
    return doc ? mapToDomain(doc) : null;
  }

  async findByUserId(userId: string): Promise<Application[]> {
    const docs = await ApplicationModel.find({ userId: new mongoose.Types.ObjectId(userId) }).sort({ createdAt: -1 });
    return docs.map(mapToDomain);
  }

  async save(application: Omit<Application, "id"> & { id?: string }): Promise<Application> {
    if (application.id) {
      const doc = await ApplicationModel.findByIdAndUpdate(
        application.id,
        {
          userId: new mongoose.Types.ObjectId(application.userId),
          jobDescription: application.jobDescription,
          originalCvFileName: application.originalCvFileName,
          originalCvText: application.originalCvText,
          tailoredCvText: application.tailoredCvText,
          coverLetterText: application.coverLetterText,
          fitScore: application.fitScore,
          matchedSkills: application.matchedSkills,
          missingSkills: application.missingSkills,
        },
        { new: true }
      );
      if (!doc) throw new Error("Application not found for update");
      return mapToDomain(doc);
    } else {
      const doc = new ApplicationModel({
        userId: new mongoose.Types.ObjectId(application.userId),
        jobDescription: application.jobDescription,
        originalCvFileName: application.originalCvFileName,
        originalCvText: application.originalCvText,
        tailoredCvText: application.tailoredCvText,
        coverLetterText: application.coverLetterText,
        fitScore: application.fitScore,
        matchedSkills: application.matchedSkills,
        missingSkills: application.missingSkills,
      });
      await doc.save();
      return mapToDomain(doc);
    }
  }
}
