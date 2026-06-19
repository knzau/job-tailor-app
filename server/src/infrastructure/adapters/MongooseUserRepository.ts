import { User } from "../../domain/entities.js";
import { IUserRepository } from "../../domain/ports.js";
import { UserModel, IUserDocument } from "../database/schemas.js";

function mapToDomain(doc: IUserDocument): User {
  return new User(
    doc._id.toString(),
    doc.email,
    doc.passwordHash,
    doc.googleId,
    doc.name,
    doc.picture,
    doc.createdAt,
    doc.updatedAt
  );
}

export class MongooseUserRepository implements IUserRepository {
  async findById(id: string): Promise<User | null> {
    const doc = await UserModel.findById(id);
    return doc ? mapToDomain(doc) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const doc = await UserModel.findOne({ email });
    return doc ? mapToDomain(doc) : null;
  }

  async findByGoogleId(googleId: string): Promise<User | null> {
    const doc = await UserModel.findOne({ googleId });
    return doc ? mapToDomain(doc) : null;
  }

  async save(user: Omit<User, "id"> & { id?: string }): Promise<User> {
    if (user.id) {
      const doc = await UserModel.findByIdAndUpdate(
        user.id,
        {
          email: user.email,
          passwordHash: user.passwordHash,
          googleId: user.googleId,
          name: user.name,
          picture: user.picture,
        },
        { new: true }
      );
      if (!doc) throw new Error("User not found for update");
      return mapToDomain(doc);
    } else {
      const doc = new UserModel({
        email: user.email,
        passwordHash: user.passwordHash,
        googleId: user.googleId,
        name: user.name,
        picture: user.picture,
      });
      await doc.save();
      return mapToDomain(doc);
    }
  }
}
