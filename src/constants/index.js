export const CLOUD_NAME = "wumiqaqs";
export const UPLOAD_PRESET = "family_photos";
export const JESUS_IMAGE_URL = "/jesus.png";
export const ADMIN_EMAIL = "georgysajanthysseril@gmail.com";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_PDF_BYTES = 15 * 1024 * 1024;

export const DIVISION_LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"];

export const branches = [
  {
    id: 1,
    name: "Thysseril",
    symbol: "🌳",
    founder: "Varky",
    divisions: 4,
  },
  {
    id: 2,
    name: "Manakalam-Methikalam",
    symbol: "🌳",
    founder: "Luka",
    divisions: 5,
  },
  {
    id: 3,
    name: "Pathiparambil",
    symbol: "🌳",
    founder: null,
    divisions: 3,
    divisionNames: [
      "Pathiparambil A (Varky)",
      "Pathiparambil B (Ouyseph)",
      "Pathiparambil C (Matthayi)",
    ],
  },
];

export const categories = [
  { id: "father", label: "Father (Priest)" },
  { id: "sister", label: "Sister (Nun)" },
  { id: "other", label: "Other Member" },
];

export const emptyForm = {
  name: "",
  religiousName: "",
  orderCode: "",
  branch: "1",
  division: "A",
  generation: "1",
  parentId: "",
  category: "other",
  status: "active",
  dob: "",
  phone: "",
  email: "",
  address: "",
  spouse: "",
  parents: "",
  children: "",
  bio: "",
  testimony: "",
  photoCaption: "",
};

export const emptyPostForm = {
  title: "",
  subtitle: "",
  description: "",
  link: "",
  date: "",
};
