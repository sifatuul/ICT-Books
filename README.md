# ICT Books Work Management Database (v2)

Upgraded 2-level (**Book → Chapter → Files & Images**) GitHub Pages portal for ICT Books work management.

## Folder Hierarchy

Place each book as a folder in the root of your GitHub repository, and put chapter folders inside each book folder:

```text
<Repo Root>/
├── index.html
├── style.css
├── script.js
├── font.ttf
├── creator pic.png                         <-- Add your profile photo manually here
├── HSC ICT (2026)/                         <-- Level 1: Book Folder (shown on Home Page)
│   ├── HSC_ICT_Full_Book.zip               <-- Optional Book-level Master File
│   ├── অধ্যায় ০১ - তথ্য ও যোগাযোগ প্রযুক্তি/   <-- Level 2: Chapter Subfolder (shown in Sidebar)
│   │   ├── Chapter_01_Master.zip           <-- Highlighted Master File
│   │   ├── Lecture_Notes.pdf
│   │   ├── Editable_Doc.docx
│   │   └── Images/                         <-- Image Subfolder (shown in Gallery)
│   │       └── diagram_01.png
│   └── অধ্যায় ০২ - কমিউনিকেশন সিস্টেমস/
└── Class 9-10 ICT/                         <-- Another Book Folder
    └── অধ্যায় ০১ - তথ্য ও যোগাযোগ প্রযুক্তি/
```

## Quick Setup

1. Create a new public GitHub repository (e.g., `ICT-Books`) and upload all files from this folder.
2. Open `script.js` and update the top `CONFIG` block if needed:
   - `USERNAME`: `'sifatuul'`
   - `REPO`: `'ICT-Books'` (match your exact GitHub repository name)
   - `BRANCH`: `'main'`
   - `ACCESS_PASSWORD`: `'ICT2027'` (change to your preferred password)
3. Enable **GitHub Pages** (`Settings → Pages → Deploy from branch → main / root`).
4. Whenever you push new books or chapters, click the **সিঙ্ক (Sync)** button in the top bar to refresh the session cache immediately.

## Coordinator Profile
- **Name:** MD Sifatul Islam
- **TRSP ID:** TRSP ID - 860
- **Phone / WhatsApp:** 01914510064
