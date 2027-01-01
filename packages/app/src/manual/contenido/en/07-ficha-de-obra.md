# Artwork sheet

Everything you see and can do when you open an artwork: view it, edit it, produce reports and delete it.

## Opening an artwork

In **Artworks**, click the artwork's card. The title is at the top; to go back use the **✕**, which returns to wherever you opened the artwork from: to the list, or to the selection if you opened it from a selection. From the [Images](cap:galeria-de-obras) view you can also open it with **View this artwork** or with right-click → **Open sheet**.

## What the sheet shows

- The image of the artwork. If you click it, it opens large. Right-clicking it (either the thumbnail or the large view) opens a menu with **Export image…**, **Post on Instagram…**, **Open in Photoshop**, **Open in Lightroom** and **Rebuild images**; see below.
- A one-line **summary**: artist, year, category and subtype.
- **Tags** to read at a glance: the inventory code, availability (how many copies are still available, or the status for a unique artwork; click it to go down to the details of the **Copies**, with every copy in view) and **In Lightroom** if the artwork is included in Lightroom Classic.
- The details grouped in blocks, each one in its own box with the name above and the value below: **The piece** (edition, technique, support, dimensions, weight…), **Editing and file** for photography or **Creation** for other categories (year, editing software, file details…) and **Technical details**. Below them, for photography, the **Shooting data** strip (capture date, camera, ISO, shutter speed, aperture and focal length). Only filled fields appear.
- The **Capture location** (for photography), the **Statement** and the **Notes**, folded: you see the first line and click to open the full text. Below them, the artwork's **Tags**.
- Further down, the list of **Copies**: the copies of the artwork. See [Copies and statuses](cap:copias).

Next to the image are the **Edit artwork**, **Try framing** (see below), **Generate report** and **Ps** (**Open in Photoshop**) buttons and, if it's your own digital photo with an original file loaded and **Included in Lightroom Classic** set to **Yes**, **LrC** (**Open in Lightroom Classic** — see [Lightroom Classic](cap:lightroom-classic)). The **More** button opens the rest: **Add to selection…** (see [Selections and dossier](cap:selecciones-y-dossier)), **Rebuild images** (if there is an original file) and **Delete artwork**.

## Warning about the original file

When you open the sheet, the program checks the **original file location**. If there is a problem, it shows a yellow warning:

- **Not set**: shown for digital photographs and synthographs that don't have it yet.
- **File not found**: it was moved or renamed, or the drive where it lives isn't connected.

You can keep using the sheet: close the warning with **Esc** or the **✕**. After choosing the file you stay in the same place.

Until it is solved, the **Original file location** field is marked in yellow when you **edit the artwork**. Click the ⚠️ symbol to see the message again. To solve it, click **Choose file…** in the warning itself (or connect the drive). This check happens in Recer Studio.

## The right-click menu on the image

Right-clicking the image (the thumbnail or the large view) opens a menu with several options. **Post on Instagram…** is there if you entered your user name in [My profile](cap:mi-perfil) (see below).

### Export image…

- If the artwork doesn't have the **Original file location** loaded, the notice "Can't export: this artwork doesn't have the original file loaded (see "Original file location" in Edit artwork)." appears and nothing opens.
- If it does, a window opens where you choose:
  - **Format**: **JPG**, **TIFF** or **Original (exact copy of the file, unchanged)**.
  - For JPG or TIFF, also: the **Color depth** (TIFF only: **8 bits** or **16 bits per channel**; JPG is always 8 bits) and the **Resize** checkbox. If you leave it unticked, the image comes out at its **original size**. If you tick it, you choose the **Reference side** (**Short side** or **Long side**), the **Unit of measure** (**Pixels** or **Centimeters**) and the **Size** of that side; in centimeters also the **Resolution (ppi)**, used to convert centimeters to pixels (for example, 30 cm at 300 ppi is 3543 pixels) and written into the file. It won't be enlarged: if the original file is smaller than this size, it's exported at its real size. The exported file has the **original's color profile embedded** and colors are left untouched; if the original has no profile (or is grayscale or CMYK), it is converted to sRGB with that profile embedded.
  - A **Copyright (optional)** field, suggested as "© [artist's name] [current year]"; you can delete or change it, and it's saved as metadata inside the exported file.
- Click **Export…**: it first asks where to save the new file (folder and name), and only then generates it.

> With **Original** the file is exported exactly as it is, whatever format it's in. With JPG or TIFF, the program needs to be able to read the original file: for now it works with PSD, PSB, TIFF, JPG and camera RAW (CR2, NEF, ARW, ORF, DNG).

### Rebuild the images from the original file

With **More** → **Rebuild images** or the right-click on the image, Recer regenerates the sheet image and the thumbnail from the original file. Use it after editing the file in Lightroom or Photoshop.

### Open in Photoshop

Opens the original file in Adobe Photoshop (the newest copy, if there are several versions installed on the computer).

- If the artwork doesn't have the **Original file location** loaded, the program asks you to choose that file. It saves it in the artwork and from then on it opens directly.
- If there's no copy of Photoshop installed on the computer, "Couldn't open the file in Photoshop. You might not have it installed on this computer." appears.

This is the same thing the **Ps** button above does: both ways are there, use whichever is more convenient.

### Open in Lightroom

This is the same as the **LrC** button (see above and [Lightroom Classic](cap:lightroom-classic)), also available from this menu.

- If the artwork doesn't have the **Original file location** loaded, the notice "Can't open in Lightroom: this artwork doesn't have the original file loaded (see "Original file location" in Edit artwork)." appears and nothing else happens.

## Editing the artwork

1. Click **Edit artwork**. The sheet turns into a form with the current data, organized in sections (adding a new artwork, by contrast, shows all the fields together). See [Adding a new artwork](cap:nueva-obra).
2. Open the section you need by clicking its title and change the details. The sections are **Identification** (open at first), **Category and classification** (the category, the subtype and, in photography, the series or project), **Capture data** (in the other categories, **Creation data**), **Master file** (in digital photography: the original file location, whether it is included in Lightroom, the format, the color space and the custody; in the others it is the rigorous record of each type; the synthography one also includes the original file location and Lightroom, and in the other types of photography the negative location is under **Category and classification**), **Edition, copies and size** and **Statement, notes and tags** (in Recer Space, **Statement, notes, provenance and tags**). The artwork image always stays at the top, outside the sections: the thumbnail on the left, with **Change image…** and **Remove image** beside it, and **Expand all** on the right. To the right of each title it says **Complete**, **Empty** or how many fields are left to fill in (not all of them are required). When you open a section, the one that was open closes by itself. To see everything at once, click **Expand all** (top right): it opens all six sections together, and the same button then reads **Collapse all** to close them. In the Statement and notes section there are also **Statement in English** and **Notes in English** (optional): an English report uses them, and if they are empty it uses the Spanish text; with Spanish and English together both appear. The save and cancel buttons always stay in view at the bottom.
3. Click **Save changes**.

Things worth knowing when editing:

- **Image**: you can change it or remove it with **Remove image**. Before saving you can change your mind with **Undo** ("The image will be removed when you save the changes.").
- **Turning a unique artwork into an edition, or the other way around**: this is only possible if the copies have no history of their own. If any of them already has a status (sold, reserved, on display…) or loaded data, the program doesn't allow it and tells you which ones they are. The same applies to a **non-editioned** artwork (sold without limit): when editing it you can switch it to **Unique artwork** or **Edition artwork** with the same criterion, that is, only if at most one of its copies has history of its own (for example, a single sale made); that copy is kept and the other, blank ones are deleted. A unique or an edition artwork can be switched to **Non-editioned**; for an edition the same criterion applies (at most one copy with history), a single copy numbered 1 is kept and the artist's proofs are preserved.
- **Lowering the number of editions or artist's proofs**: the program removes the ones with the highest numbers. It only allows it if those copies have no history of their own, and before saving it tells you exactly which ones will be removed ("This action can't be undone").
- **Adding artist's proofs**: in unique, editioned and non-editioned artworks, the artist's proofs field also lets you raise the number (even if you had deleted them all); the new ones are created blank.
- **Changing the category**: the data specific to the previous category is replaced by that of the new one.
- While you edit, the ✕ at the top reads **Cancel** and takes you back to the artwork sheet; only from the sheet does it take you to the list.
- If you leave with unsaved changes, the program asks **Leave anyway and discard them?**, with the options **Yes, leave without saving** and **Keep editing**.

## Try framing

**Try framing** shows how the work would look framed, hanging on a wall. The button appears when the work has an image (not for sculpture or new media).

The window starts with the work's photo and, if it has **dimensions** saved, with its size. On the left you choose:

- **Width** and **Height** of the work: fill in one and the other follows the photo proportions.
- **Frame type**: **Classic**, **Floating**, **Reverse** (thin, with the work flush, common for canvas) or **No frame**.
- **Moulding**: **Wood** (**Grained** or **Smooth**, with its brightness) or **Aluminium** (**Flat** or **Rounded**), the colour and the face width.
- **Print**: **Paper** or **Canvas**, **Matte** or **Gloss**.
- **Mat**: colour, margin, and whether it **Overlaps the photo** or leaves a **White border**.
- For floating frames, the **Photo spacing** (or **Edge to edge**) and the **Backing**: plain, rustic weave, the image mirrored, blurred or enlarged, or **My backing**.
- For reverse frames, the **Gap** between work and frame and its colour.
- The **Wall**.

For the mat, and for the spacing of floating frames, you can tick **Different size at top and bottom** and give one size for the sides, another for the top and another for the bottom.

Wherever you choose a colour, besides the swatches you have **Other colour…** and the eyedropper (**Pick a colour from the image**): click it and then click the image to use that colour.

Below the image, **Show the measurements over the image** draws the measurements with arrows. While it is ticked, the downloads include them too.

> Colours and textures are an approximation to help you decide. Before ordering, confirm the moulding and mat with your framer.

If you have Photoshop installed, **Open in Photoshop with wall** or **frame only** saves the image where you choose and opens it in Photoshop.

If the artwork has **Included in Lightroom Classic** set to **Yes** and an original file loaded, you get **Save to Lightroom with wall** and **Save to Lightroom, frame only**. See [Lightroom Classic](cap:lightroom-classic).

### Diptychs, triptychs and polyptychs

Each piece appears in its own frame, all matching, and you can adjust the **Gap between frames**. Width and height are those of each piece (the largest, if they differ). The Photoshop background is not available for these artworks.

### Saving proposals

1. Type a **Name** and click **Save**. The proposal stays with the work and you can open it again at any time.
2. To compare, change what you like and click **Save as new**.
3. Tick **This is the chosen one** on the one you will use: it opens first.

If the work has a **Series or project**, **Apply to the whole series** saves that framing in the other works by the same artist in the same series. Each keeps its own photo and size.

### Recording it on a copy

When **editing a copy**, **Use a saved framing** fills in **Mounting / Conservation** and **Final size framed (mm)** from the proposal you pick. If the copy has its own **dimensions**, the final size is worked out from them. You can edit the text before saving.

### Downloading the image

- **Download with wall (JPG)**: to show how it would look hanging.
- **Download frame only (PNG)**: no wall, with a transparent background.

### A backing made in Photoshop

1. In **Floating**, choose **My backing** and click **Download the photo for Photoshop**.
2. In Photoshop, extend the canvas from the centre (with the Crop tool and the Option key) up to the size shown in the window, and fill it with **Generative Expand**.
3. Export it without resizing and choose it in **Load the expanded photo**.

## Post on Instagram

Recer prepares the post and you finish publishing it on Instagram. **Post on Instagram…** appears once you have entered your **Instagram** user name in [My profile](cap:mi-perfil). It is in the right-click menu on the artwork's image, in the **Try framing** window (it posts the framed work) and in [selections](cap:selecciones-y-dossier) (up to 20 images in a single post).

1. Check the text of the post; you can change it.
2. Click **Choose folder and prepare images…**: the program saves the photos, ready to use, in a new folder and copies the text.
3. Click **Open Instagram** and log in to your account.
4. On Instagram, choose **Create** → **Post** and the images in that folder.
5. Paste the text and click **Share**.

## Generating reports for the artwork

Click **Generate report**. You choose which report to produce:

- **Sheet of the piece**: all the artwork's data, with the image centered at the top and the data grouped under the same titles as the on-screen sheet (see [Reports and PDF documents](cap:informes)). If it's an edition you can include **All series** or **Choose specific series** (ticking which ones).
- **Unavailable series (detail)**: the detail of the copies that are not available (sold, reserved, on display…).
- **Available series (detail)**: the detail of the available copies.
- **Detail of the first available series**: only the first free copy.
- **Report for third parties**: meant for sharing: it doesn't include the editing software or the file's technical data.

You also choose the language, whether it carries the logo, the date in the letterhead, whether the **Notes** and the **Statement** are included (when the artwork has them) and the signature. See [Reports and PDF documents](cap:informes).

## Deleting an artwork

1. Click **More** and choose **Delete artwork**.
2. "Delete this artwork? This can't be undone." appears. Confirm with **Yes, delete** or cancel.

If the artwork has recorded sales, it can't be deleted, so that history isn't lost. You would first have to deal with those sales (for example, by cancelling them).
