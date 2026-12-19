import {
  createContext,
  useContext,
  useState,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react";

type UploadDraft = {
  description: string;
  wordInput: string;
  words: string[];
  tagInput: string;
  tags: string[];
  isPublic: boolean;
};

type UploadDraftContextType = {
  draft: UploadDraft;
  setDraft: Dispatch<SetStateAction<UploadDraft>>;
};

const initialDraft: UploadDraft = {
  description: "",
  wordInput: "",
  words: [],
  tagInput: "",
  tags: [],
  isPublic: true,
};

const UploadDraftContext =
  createContext<UploadDraftContextType | null>(null);

export function UploadDraftProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [draft, setDraft] = useState<UploadDraft>(initialDraft);

  return (
    <UploadDraftContext.Provider value={{ draft, setDraft }}>
      {children}
    </UploadDraftContext.Provider>
  );
}

export function useUploadDraft() {
  const context = useContext(UploadDraftContext);

  if (!context) {
    throw new Error("UploadDraftProvider is missing.");
  }

  return context;
}
