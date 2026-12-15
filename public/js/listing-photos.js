document.addEventListener("DOMContentLoaded", () => {
  const input = document.getElementById("images");
  const preview = document.getElementById("imagePreview");

  if (!input || !preview) return;

  input.addEventListener("change", () => {
    preview.innerHTML = "";

    const files = Array.from(input.files);
    console.log("Selected files:", files.length, files);

    if (files.length > 10) {
      alert("You can upload a maximum of 10 photos at once.");
      input.value = "";
      return;
    }

    const invalidFile = files.find(
      (file) =>
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 5 * 1024 * 1024,
    );

    if (invalidFile) {
      alert("Each photo must be JPG, PNG, or WEBP and no larger than 5 MB.");
      input.value = "";
      return;
    }

    files.forEach((file, index) => {
      const reader = new FileReader();

      reader.onload = (event) => {
        const card = document.createElement("div");
        card.className = "preview-photo";

        const image = document.createElement("img");
        image.src = event.target.result;
        image.alt = "Selected property photo";

        card.appendChild(image);

        if (index === 0) {
          const badge = document.createElement("span");
          badge.className = "cover-badge";
          badge.textContent = "Cover photo";
          card.appendChild(badge);
        }

        preview.appendChild(card);
      };

      reader.readAsDataURL(file);
    });
  });
});
