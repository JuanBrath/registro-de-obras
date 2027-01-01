# Lightroom Classic

How to add an artwork to Recer Studio starting from a Lightroom Classic photo, and how to remove the connection.

## How it works

Recer Studio works on its own, without Lightroom. If you use Lightroom Classic, you can install an optional plug-in that adds a menu to send the selected photo: Recer Studio opens on **New artwork** with the image and the photo's details already loaded. Then you choose whether it is a unique artwork or an edition, fill in the rest and save.

## Installing the plug-in

1. In Recer Studio, click the gear ⚙ (**Settings**) and find the **Lightroom Classic** group.
2. Click **Install plug-in**. The notice "Done. Quit and reopen Lightroom Classic for the menu to appear." shows up.
3. Quit Lightroom Classic and open it again.
4. If the menu doesn't appear: in Lightroom, **File › Plug-in Manager…**, click **Add** and choose the `RecerStudio.lrplugin` folder, which is in `~/Library/Application Support/Adobe/Lightroom/Modules/` (on a Mac) or in `%APPDATA%\Adobe\Lightroom\Modules\` (on Windows).

## Adding an artwork from Lightroom

1. In Lightroom Classic, choose the photo (for example, in the Library module).
2. Open the menu **Library › Plug-in Extras › Add artwork to Recer Studio…**. It's also under **File › Plug-in Extras**.
3. Lightroom prepares a JPG copy of the photo and opens Recer Studio.
4. Recer Studio opens **New artwork** with the details loaded. Check them, choose under **Is an edition** whether it's a **Unique artwork** or an **Edition artwork**, and click **Save artwork**. See [Adding a new artwork](cap:nueva-obra).

- If several photos are selected, all of them are sent. See **Adding several photos at once** below.
- Lightroom is not modified: neither the photo nor the catalog changes.
- If Recer Studio was already open, it's enough for it to come back to the front: it opens **New artwork** by itself. If you had an artwork screen open (a form or a sheet being edited), it asks before discarding it.
- If you haven't opened your records yet (you're on the welcome screen), the artwork waits: when you enter **Recer Studio**, **New artwork** opens. **My info** must be filled in. See [My profile](cap:mi-perfil).

## Adding several photos at once

1. In Lightroom Classic, select all the photos you want to add.
2. Use the same menu, **Add artwork to Recer Studio…**. Lightroom prepares the copies (many photos take a while) and opens Recer Studio.
3. Recer shows the list and asks once for what applies to all of them: **Unique artwork**, **Edition artwork** (with the **Total edition size**) or **Non-editioned (sold without limit)**. In Recer Space, the artist too.
4. Press the **Create the records** button, which shows how many there are. They are saved one after another, without opening them, and at the end you see how many were created.

- The title is the Lightroom one; if the photo has none, the file name is used.
- Photos already in the registry (same original file) are skipped. A virtual copy uses the same file as its original.
- Artist's proofs are not added: if you need them, send that photo on its own.
- If the plug-in was already installed, first press **Update plug-in** in Settings and restart Lightroom Classic.

## Which details are loaded

- **Artwork image**: a JPG copy of the photo, up to 2400 pixels on a side, with your Lightroom adjustments.
- **Title**: the photo's title in Lightroom.
- **Year / Period**: the year of the capture date.
- **Category**: **Photography and Alternative Processes**, with the digital Fine Art subtype (you can change it).
- **Capture date**, **Editing software** (Adobe Lightroom Classic) and the **Capture data**: camera, ISO, shutter speed, aperture and focal length.
- **Original file location**: the path of the Lightroom file (the file is not copied).
- **Included in Lightroom Classic**: **Yes**.
- **Tags**: the photo's keywords.
- **Rating**: the photo's stars.

Whatever Lightroom doesn't have stays empty. It's best to fill in the title and the keywords in Lightroom (Library module, Metadata panel).

## Opening a photo in Lightroom from Recer Studio

It also works the other way: if an artwork has its **Original file location** filled in (personal records only, digital photography), an **LrC** (**Open in Lightroom Classic**) button appears in the edit form, on the same line as **Included in Lightroom Classic**, when it is set to **Yes**. On the artwork's sheet (without entering edit mode) the same **LrC** button is next to **Edit artwork**, and you can also ask for it with **Open in Lightroom** from the right-click menu on the image — see [Artwork sheet](cap:ficha-de-obra). Also, in **Artworks** you can turn on an **LrC** shortcut on the photos (see [Artworks](cap:obras)). All of these do the same thing: Lightroom comes to the front (opening it if it wasn't running) and, if the plug-in is installed, searches for that photo in whichever catalog you have open and selects it in the Library.

- If Lightroom can't find it (it was moved to another folder, or it belongs to a different catalog), the notice appears as a dialog inside Lightroom.
- If you just opened Lightroom, it may take a few seconds to check the request: wait a moment before trying again.
- It needs the plug-in installed and up to date (see below); if you just installed or updated it, quit and reopen Lightroom Classic once for it to start working.

> Next to the **LrC** button on the artwork's sheet, a **Ps** (**Open in Photoshop**) button may also appear, unrelated to Lightroom: it opens the original file in Adobe Photoshop. It's available for any artwork category, not just photography — see [Artwork sheet](cap:ficha-de-obra).

## Save a framing to Lightroom

In the framing window, **Save to Lightroom with wall** or **Save to Lightroom, frame only** puts the file next to the original, with `_enmarcado` in its name and without overwriting anything. The plug-in adds it to the catalog, stacked with the original, and selects it.

> If the plug-in was already installed, update it in **Settings** and restart Lightroom.

## If nothing is loaded

- Check that the plug-in is up to date: in Recer Studio, gear ⚙ › **Lightroom Classic**. If it says there is a newer version, click **Update plug-in** and restart Lightroom Classic.
- If Recer Studio opens but **New artwork** doesn't appear, check that **My info** is already filled in: you can't continue without it.
- If something went wrong, close Recer Studio and send the photo again from Lightroom.

## When the LrC button appears

It depends on the **Included in Lightroom Classic** field, below **Original file location** (personal registry, digital photography only). The button appears when the field is set to **Yes** and the artwork has an original file.

- If the artwork arrives from Lightroom, the field is filled in with **Yes** automatically.
- If you add it any other way, it starts empty (**Choose…**) and you set it to **Yes** or **No**.
- You can change it at any time from **Edit artwork**.
- If you send from Lightroom the photo of an artwork you already had (same original file location), its sheet opens and the field becomes **Yes**.

Setting **Yes** does not add the photo to Lightroom: it only records that it is already in your catalog.

## Removing the connection

1. In Recer Studio, click the gear ⚙ and, under **Lightroom Classic**, click **Remove plug-in**.
2. Restart Lightroom Classic for the menu to disappear.

Recer Studio keeps working the same as always: artworks are added by hand from **Artworks › New artwork**. See [Artworks](cap:obras).
