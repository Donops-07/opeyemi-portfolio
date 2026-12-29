import mongoose, { Schema, type Model } from "mongoose";
import type { IContactDocument } from "@portfolio/shared";

export class ContactStorageUnavailableError extends Error {
  public readonly code = "CONTACT_STORAGE_UNAVAILABLE" as const;

  constructor(message = "Contact storage is temporarily unavailable.") {
    super(message);
    this.name = "ContactStorageUnavailableError";
  }
}

const contactLeadSchema = new Schema<IContactDocument>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 150 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    persona: {
      type: String,
      required: true,
      enum: ["recruiter", "developer", "casual"],
      default: "casual",
    },
    ipHash: { type: String, required: true, index: true },
    status: {
      type: String,
      required: true,
      enum: ["UNREAD", "REPLIED", "ARCHIVED"],
      default: "UNREAD",
      index: true,
    },
  },
  {
    timestamps: true,
    collection: "contact_leads",
  }
);

const ContactLeadModel: Model<IContactDocument> =
  (mongoose.models.ContactLead as Model<IContactDocument> | undefined) ??
  mongoose.model<IContactDocument>("ContactLead", contactLeadSchema);

let connectPromise: Promise<typeof mongoose> | null = null;

async function connectIfNeeded(): Promise<void> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new ContactStorageUnavailableError("MONGODB_URI is not configured.");
  }

  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!connectPromise) {
    connectPromise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 4000,
        socketTimeoutMS: 6000,
        maxPoolSize: 5,
      })
      .finally(() => {
        connectPromise = null;
      });
  }

  try {
    await connectPromise;
  } catch (err) {
    throw new ContactStorageUnavailableError(
      `Failed to connect to contact database: ${(err as Error).message}`
    );
  }
}

export interface PersistContactLeadInput {
  leadId: string;
  name: string;
  email: string;
  message: string;
  persona: IContactDocument["persona"];
  ipHash: string;
}

export async function persistContactLead(
  input: PersistContactLeadInput
): Promise<{ saved: true; id: string }> {
  await connectIfNeeded();

  try {
    const doc = await ContactLeadModel.create({
      name: input.name,
      email: input.email,
      message: input.message,
      persona: input.persona,
      ipHash: input.ipHash,
      status: "UNREAD",
    });

    return { saved: true, id: String(doc._id || input.leadId) };
  } catch (err) {
    throw new ContactStorageUnavailableError(
      `Failed to save contact lead: ${(err as Error).message}`
    );
  }
}
