interface Window {
  /** Exposed by src/preload/preload.ts. */
  bdg?: {
    apiOrigin?: string;
    credentials: {
      load(): Promise<string | null>;
      /** False when the system has no secure storage; the session then ends with the app. */
      save(token: string): Promise<boolean>;
      clear(): Promise<void>;
    };
    /** Opens a copy in the default application; false when the system has none for the type. */
    openDocument(filename: string, content: ArrayBuffer): Promise<boolean>;
  };
}
