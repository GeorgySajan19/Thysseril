import { useState } from "react";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "../firebase"; // adjust path if needed

function PhotoUpload() {
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [progress, setProgress] = useState("");

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      setUploading(true);
      setProgress("Uploading...");

      // Create a unique name for the file
      const fileName = `user-photos/${Date.now()}-${file.name}`;
      const storageRef = ref(storage, fileName);

      // Upload the file
      await uploadBytes(storageRef, file);

      // Get the download URL
      const url = await getDownloadURL(storageRef);
      setImageUrl(url);
      setProgress("Upload successful!");
    } catch (error) {
      console.error("Upload failed:", error);
      setProgress("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ padding: "20px", textAlign: "center" }}>
      <h3>Upload Your Photo</h3>

      <input
        type="file"
        accept="image/*"
        onChange={handleUpload}
        disabled={uploading}
      />

      {progress && <p>{progress}</p>}

      {imageUrl && (
        <div style={{ marginTop: "20px" }}>
          <p>Your uploaded photo:</p>
          <img
            src={imageUrl}
            alt="Uploaded"
            style={{ maxWidth: "300px", borderRadius: "8px" }}
          />
        </div>
      )}
    </div>
  );
}

export default PhotoUpload;