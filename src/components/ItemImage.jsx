import { useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";

function ItemImage({ item, className = "" }) {
  const [imageUrl, setImageUrl] = useState("");
  const [imageState, setImageState] = useState("loading");

  useEffect(() => {
    if (!item?.imageUrl) {
      setImageUrl("");
      setImageState("empty");
      return undefined;
    }

    const controller = new AbortController();
    let objectUrl = "";
    setImageUrl("");
    setImageState("loading");
    apiRequest(item.imageUrl, { responseType: "blob", signal: controller.signal })
      .then((image) => {
        objectUrl = URL.createObjectURL(image);
        setImageUrl(objectUrl);
        setImageState("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setImageUrl("");
          setImageState("unavailable");
        }
      });

    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [item?.id, item?.imageUrl]);

  if (!imageUrl) {
    const text = imageState === "loading" ? "Loading photo…" : imageState === "empty" ? "No photo" : "Photo unavailable";
    return <div className={`${className} item-image-placeholder`} role="img" aria-label={`${item?.name || "Item"} image ${imageState}`}>{text}</div>;
  }
  return <img className={className} src={imageUrl} alt={item?.name || "Reported item"} />;
}

export default ItemImage;
