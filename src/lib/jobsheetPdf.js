import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getProjectStation } from './supabase';

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

function toRoman(num) {
  return ROMAN_NUMERALS[num - 1] || String(num);
}

function isPresent(value) {
  return value !== null && value !== undefined && String(value).trim() !== '';
}

function normalizeEquipmentLabel(label) {
  return String(label).replace(/\bsaptula\b/gi, (match) =>
    match[0] === match[0].toUpperCase() ? 'Spatula' : 'spatula'
  );
}

function formatRupiah(amount) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '';
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

export function buildJobsheetFilename(title) {
  const cleaned = String(title || 'Recipe')
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return `${cleaned || 'Recipe'}-Jobsheet.pdf`;
}

function formatCategoryHeader(project, station) {
  const parts = [station.toUpperCase()];
  if (isPresent(project.category) && project.category !== station) {
    parts.push(String(project.category).trim().toUpperCase());
  }
  return parts.join(' — ');
}

function extractIngredients(project) {
  if (!Array.isArray(project.ingredients)) return [];
  return project.ingredients
    .map((ing) => {
      if (typeof ing === 'string') {
        const name = ing.trim();
        return name ? { name, quantity: '', unit: '' } : null;
      }
      if (!ing || typeof ing !== 'object') return null;
      const name = String(ing.name || '').trim();
      if (!name) return null;
      return {
        name,
        quantity: ing.quantity ?? '',
        unit: String(ing.unit || '').trim(),
        unitPrice:
          typeof ing.unit_price === 'number'
            ? ing.unit_price
            : typeof ing.harga_satuan === 'number'
              ? ing.harga_satuan
              : typeof ing.price === 'number'
                ? ing.price
                : null,
        totalCost:
          typeof ing.total_cost === 'number'
            ? ing.total_cost
            : typeof ing.total_biaya === 'number'
              ? ing.total_biaya
              : null,
      };
    })
    .filter(Boolean);
}

function extractMethods(project) {
  const source =
    Array.isArray(project.instructions) && project.instructions.length > 0
      ? project.instructions
      : Array.isArray(project.tips)
        ? project.tips
        : isPresent(project.tips)
          ? [project.tips]
          : [];
  return source.map((step) => String(step || '').trim()).filter(Boolean);
}

function extractEquipment(project) {
  if (!Array.isArray(project.equipment)) return [];
  return project.equipment
    .filter((eq) => isPresent(eq))
    .map((eq) => normalizeEquipmentLabel(String(eq).trim()));
}

function extractShoppingList(project, ingredients) {
  if (Array.isArray(project.shopping_list) && project.shopping_list.length > 0) {
    const valid = project.shopping_list.filter(
      (row) =>
        row &&
        isPresent(row.name || row.nama_bahan) &&
        typeof (row.unit_price ?? row.harga_satuan) === 'number'
    );
    if (valid.length > 0) {
      return valid.map((row) => {
        const qty = row.quantity ?? row.jumlah ?? '';
        const unit = row.unit ?? row.satuan ?? '';
        const unitPrice = row.unit_price ?? row.harga_satuan;
        const total =
          typeof (row.total_cost ?? row.total_biaya) === 'number'
            ? row.total_cost ?? row.total_biaya
            : typeof qty === 'number'
              ? qty * unitPrice
              : null;
        return {
          name: String(row.name || row.nama_bahan).trim(),
          amount: [qty, unit].filter((v) => isPresent(v)).join(' '),
          unitPrice,
          totalCost: total,
        };
      });
    }
  }

  const pricedIngredients = ingredients.filter(
    (ing) => typeof ing.unitPrice === 'number' && ing.unitPrice > 0
  );
  if (pricedIngredients.length === 0) return [];

  return pricedIngredients.map((ing) => {
    const numQty = Number.parseFloat(String(ing.quantity).replace(',', '.'));
    const total =
      typeof ing.totalCost === 'number'
        ? ing.totalCost
        : !Number.isNaN(numQty)
          ? numQty * ing.unitPrice
          : null;
    return {
      name: ing.name,
      amount: [ing.quantity, ing.unit].filter((v) => isPresent(v)).join(' '),
      unitPrice: ing.unitPrice,
      totalCost: total,
    };
  });
}

function extractCosting(project, shoppingItems) {
  const rawCosting =
    project.food_cost && typeof project.food_cost === 'object' ? project.food_cost : {};

  const totalFromShopping =
    shoppingItems.length > 0
      ? shoppingItems.reduce(
          (sum, row) => sum + (typeof row.totalCost === 'number' ? row.totalCost : 0),
          0
        )
      : null;

  const bahanBaku =
    rawCosting.bahan_baku ?? project.bahan_baku ?? (totalFromShopping > 0 ? totalFromShopping : null);
  const modal = rawCosting.modal ?? project.modal ?? null;
  const bep = rawCosting.bep ?? project.bep ?? null;
  const perPorsi =
    rawCosting.biaya_per_porsi ??
    project.biaya_per_porsi ??
    (typeof bahanBaku === 'number' && Number(project.servings) > 0
      ? bahanBaku / Number(project.servings)
      : null);

  const entries = [];
  if (typeof bahanBaku === 'number') entries.push(['Bahan Baku', formatRupiah(bahanBaku)]);
  if (typeof modal === 'number') entries.push(['Modal (Dibulatkan)', formatRupiah(modal)]);
  if (isPresent(bep)) {
    entries.push(['BEP', typeof bep === 'number' ? formatRupiah(bep) : String(bep)]);
  }
  if (typeof perPorsi === 'number') entries.push(['Biaya per Porsi', formatRupiah(perPorsi)]);

  return entries;
}

function extractWorkSequence(project) {
  const raw = Array.isArray(project.work_sequence)
    ? project.work_sequence
    : Array.isArray(project.urutan_kerja)
      ? project.urutan_kerja
      : [];

  return raw
    .map((step) => {
      if (!step || typeof step !== 'object') return null;
      const activity = String(step.activity || step.aktivitas || '').trim();
      const time = String(step.time || step.waktu || '').trim();
      if (!activity) return null;
      return { activity, time };
    })
    .filter(Boolean);
}

function translateDifficulty(difficulty) {
  if (!isPresent(difficulty)) return '';
  const map = { Easy: 'Mudah', Medium: 'Sedang', Hard: 'Sulit' };
  return map[difficulty] || difficulty;
}

/**
 * Generate and trigger client-side download of a formal A4 Recipe Jobsheet PDF.
 */
export function generateRecipeJobsheetPdf(project) {
  if (!project || !isPresent(project.title)) {
    throw new Error('Data resep tidak valid untuk diekspor.');
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const marginTop = 18;
  const marginBottom = 18;
  const contentWidth = pageWidth - marginX * 2;
  const maxContentY = pageHeight - marginBottom - 6;

  const inkPrimary = [31, 31, 31];
  const inkMuted = [92, 92, 92];
  const borderLine = [212, 212, 212];
  const headerFill = [243, 243, 243];

  const station = getProjectStation(project);
  let y = marginTop;

  function ensureSpace(requiredHeight) {
    if (y + requiredHeight > maxContentY) {
      doc.addPage();
      y = marginTop;
    }
  }

  function drawSectionHeading(roman, title) {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(...inkPrimary);
    doc.text(`${roman}. ${title}`, marginX, y);
    y += 2;
    doc.setDrawColor(...borderLine);
    doc.setLineWidth(0.3);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 5;
  }

  function getTableFinalY(fallbackY) {
    return doc.lastAutoTable?.finalY ?? doc.getLastAutoTable?.()?.finalY ?? fallbackY;
  }

  // ── DOCUMENT HEADER ──
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...inkMuted);
  doc.text('JOBSHEET PRAKTIK KULINER', marginX, y);
  doc.text(formatCategoryHeader(project, station), pageWidth - marginX, y, {
    align: 'right',
  });
  y += 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...inkPrimary);
  const titleLines = doc.splitTextToSize(String(project.title).trim(), contentWidth);
  doc.text(titleLines, marginX, y);
  y += titleLines.length * 7 + 1;

  // Compact Header Metadata
  const metaPairs = [];
  if (isPresent(project.servings)) {
    metaPairs.push(['Porsi', `${project.servings} Porsi`]);
  }
  if (isPresent(project.minutes)) {
    metaPairs.push(['Total Waktu', `${project.minutes} Menit`]);
  }
  if (isPresent(project.prep_time)) {
    metaPairs.push(['Persiapan', `${project.prep_time} Menit`]);
  }
  if (isPresent(project.cook_time)) {
    metaPairs.push([
      station === 'Pastry' ? 'Waktu Panggang' : 'Waktu Masak',
      `${project.cook_time} Menit`,
    ]);
  }
  if (isPresent(project.difficulty)) {
    metaPairs.push(['Tingkat Kesulitan', translateDifficulty(project.difficulty)]);
  }
  if (isPresent(project.cuisine)) {
    metaPairs.push(['Jenis Masakan', String(project.cuisine).trim()]);
  }

  // Category-specific header metadata when available
  if (station === 'Pastry') {
    if (isPresent(project.baking_temperature)) {
      metaPairs.push(['Suhu Panggang', `${project.baking_temperature}°C`]);
    }
    if (isPresent(project.pastry_type)) metaPairs.push(['Jenis Pastry', project.pastry_type]);
    if (isPresent(project.texture)) metaPairs.push(['Tekstur', project.texture]);
  } else if (station === 'Hot Kitchen') {
    if (isPresent(project.cooking_method)) metaPairs.push(['Metode Memasak', project.cooking_method]);
    if (isPresent(project.spice_level)) metaPairs.push(['Tingkat Kepedasan', project.spice_level]);
  } else if (station === 'Cold Kitchen') {
    if (isPresent(project.preparation_method)) {
      metaPairs.push(['Metode Persiapan', project.preparation_method]);
    }
    if (isPresent(project.serving_temperature)) {
      metaPairs.push(['Suhu Saji', project.serving_temperature]);
    }
  } else if (station === 'Drinks') {
    if (isPresent(project.drink_type)) metaPairs.push(['Jenis Minuman', project.drink_type]);
    if (isPresent(project.serving_temperature)) {
      metaPairs.push(['Suhu Saji', project.serving_temperature]);
    }
  }

  if (metaPairs.length > 0) {
    const colWidth = contentWidth / 3;
    const rows = [];
    for (let i = 0; i < metaPairs.length; i += 3) {
      rows.push(metaPairs.slice(i, i + 3));
    }

    y += 1;
    for (const row of rows) {
      ensureSpace(10);
      row.forEach(([label, val], idx) => {
        const cellX = marginX + idx * colWidth;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...inkMuted);
        doc.text(label.toUpperCase(), cellX, y);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...inkPrimary);
        const valLines = doc.splitTextToSize(String(val), colWidth - 4);
        doc.text(valLines[0], cellX, y + 4);
      });
      y += 9;
    }
  }

  doc.setDrawColor(...inkPrimary);
  doc.setLineWidth(0.5);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 8;

  // ── EXTRACT REAL DATA ──
  const ingredients = extractIngredients(project);
  const methods = extractMethods(project);
  const shoppingItems = extractShoppingList(project, ingredients);
  const costingEntries = extractCosting(project, shoppingItems);
  const equipment = extractEquipment(project);
  const workSequence = extractWorkSequence(project);

  let sectionIndex = 1;

  // ── SECTION I: RESEP (BAHAN & METODE) ──
  if (ingredients.length > 0 || methods.length > 0) {
    drawSectionHeading(toRoman(sectionIndex++), 'Resep');

    if (ingredients.length > 0) {
      ensureSpace(14);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...inkPrimary);
      doc.text('A. Bahan', marginX, y);
      y += 3;

      autoTable(doc, {
        startY: y,
        margin: { left: marginX, right: marginX, top: marginTop, bottom: marginBottom + 6 },
        showHead: 'everyPage',
        rowPageBreak: 'avoid',
        theme: 'grid',
        styles: {
          font: 'helvetica',
          fontSize: 9,
          textColor: inkPrimary,
          lineColor: borderLine,
          lineWidth: 0.2,
          cellPadding: { top: 2.4, right: 3, bottom: 2.4, left: 3 },
        },
        headStyles: {
          fillColor: headerFill,
          textColor: inkPrimary,
          fontStyle: 'bold',
          fontSize: 8.5,
        },
        columnStyles: {
          0: { cellWidth: 12, halign: 'center' },
          1: { cellWidth: 'auto' },
          2: { cellWidth: 42, halign: 'right' },
        },
        head: [['No.', 'Nama Bahan', 'Jumlah']],
        body: ingredients.map((ing, idx) => [
          idx + 1,
          ing.name,
          [ing.quantity, ing.unit].filter((v) => isPresent(v)).join(' ') || '-',
        ]),
      });

      y = getTableFinalY(y) + 6;
    }

    if (methods.length > 0) {
      ensureSpace(14);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...inkPrimary);
      doc.text(ingredients.length > 0 ? 'B. Metode' : 'Metode', marginX, y);
      y += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(...inkPrimary);

      methods.forEach((step, idx) => {
        const numberPrefix = `${idx + 1}.`;
        const textLines = doc.splitTextToSize(step, contentWidth - 8);
        const blockHeight = textLines.length * 4.6 + 2.2;
        ensureSpace(blockHeight);

        doc.setFont('helvetica', 'bold');
        doc.text(numberPrefix, marginX, y);
        doc.setFont('helvetica', 'normal');
        doc.text(textLines, marginX + 7, y);
        y += blockHeight;
      });

      y += 4;
    }
  }

  // ── SECTION II (DYNAMIC): LIST BELANJA ──
  if (shoppingItems.length > 0) {
    drawSectionHeading(toRoman(sectionIndex++), 'List Belanja');

    const totalRawCost = shoppingItems.reduce(
      (sum, row) => sum + (typeof row.totalCost === 'number' ? row.totalCost : 0),
      0
    );

    const bodyRows = shoppingItems.map((row, idx) => [
      idx + 1,
      row.name,
      row.amount || '-',
      formatRupiah(row.unitPrice),
      typeof row.totalCost === 'number' ? formatRupiah(row.totalCost) : '-',
    ]);

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: marginTop, bottom: marginBottom + 6 },
      showHead: 'everyPage',
      rowPageBreak: 'avoid',
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 9,
        textColor: inkPrimary,
        lineColor: borderLine,
        lineWidth: 0.2,
        cellPadding: { top: 2.4, right: 3, bottom: 2.4, left: 3 },
      },
      headStyles: {
        fillColor: headerFill,
        textColor: inkPrimary,
        fontStyle: 'bold',
        fontSize: 8.5,
      },
      footStyles: {
        fillColor: headerFill,
        textColor: inkPrimary,
        fontStyle: 'bold',
        fontSize: 9,
      },
      columnStyles: {
        0: { cellWidth: 12, halign: 'center' },
        1: { cellWidth: 'auto' },
        2: { cellWidth: 28, halign: 'right' },
        3: { cellWidth: 34, halign: 'right' },
        4: { cellWidth: 36, halign: 'right' },
      },
      head: [['No.', 'Nama Bahan', 'Jumlah', 'Harga Satuan', 'Total Biaya']],
      body: bodyRows,
      foot:
        totalRawCost > 0
          ? [['', 'Total Biaya Bahan Baku', '', '', formatRupiah(totalRawCost)]]
          : undefined,
    });

    y = getTableFinalY(y) + 7;
  }

  // ── SECTION III (DYNAMIC): BIAYA MAKANAN ──
  if (costingEntries.length > 0) {
    drawSectionHeading(toRoman(sectionIndex++), 'Biaya Makanan');

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: marginTop, bottom: marginBottom + 6 },
      showHead: 'everyPage',
      rowPageBreak: 'avoid',
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 9,
        textColor: inkPrimary,
        lineColor: borderLine,
        lineWidth: 0.2,
        cellPadding: { top: 2.5, right: 3, bottom: 2.5, left: 3 },
      },
      headStyles: {
        fillColor: headerFill,
        textColor: inkPrimary,
        fontStyle: 'bold',
        fontSize: 8.5,
      },
      columnStyles: {
        0: { cellWidth: 70, fontStyle: 'bold' },
        1: { cellWidth: 'auto', halign: 'right' },
      },
      head: [['Komponen Biaya', 'Nilai']],
      body: costingEntries,
    });

    y = getTableFinalY(y) + 7;
  }

  // ── SECTION IV (DYNAMIC): INVENTARIS PERALATAN (TANPA KOLOM JUMLAH/TOTAL) ──
  if (equipment.length > 0) {
    drawSectionHeading(toRoman(sectionIndex++), 'Inventaris Peralatan');

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: marginTop, bottom: marginBottom + 6 },
      showHead: 'everyPage',
      rowPageBreak: 'avoid',
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 9,
        textColor: inkPrimary,
        lineColor: borderLine,
        lineWidth: 0.2,
        cellPadding: { top: 2.4, right: 3, bottom: 2.4, left: 3 },
      },
      headStyles: {
        fillColor: headerFill,
        textColor: inkPrimary,
        fontStyle: 'bold',
        fontSize: 8.5,
      },
      columnStyles: {
        0: { cellWidth: 12, halign: 'center' },
        1: { cellWidth: 56 },
        2: { cellWidth: 'auto' },
      },
      head: [['No.', 'Menu', 'Alat']],
      body: equipment.map((tool, idx) =>
        idx === 0
          ? [
              1,
              {
                content: String(project.title).trim(),
                rowSpan: equipment.length,
                styles: { valign: 'middle', fontStyle: 'bold' },
              },
              tool,
            ]
          : [idx + 1, tool]
      ),
    });

    y = getTableFinalY(y) + 7;
  }

  // ── SECTION V (DYNAMIC): URUTAN KERJA ──
  if (workSequence.length > 0) {
    drawSectionHeading(toRoman(sectionIndex++), 'Urutan Kerja');

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: marginTop, bottom: marginBottom + 6 },
      showHead: 'everyPage',
      rowPageBreak: 'avoid',
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 9,
        textColor: inkPrimary,
        lineColor: borderLine,
        lineWidth: 0.2,
        cellPadding: { top: 2.4, right: 3, bottom: 2.4, left: 3 },
      },
      headStyles: {
        fillColor: headerFill,
        textColor: inkPrimary,
        fontStyle: 'bold',
        fontSize: 8.5,
      },
      columnStyles: {
        0: { cellWidth: 12, halign: 'center' },
        1: { cellWidth: 'auto' },
        2: { cellWidth: 34, halign: 'right' },
      },
      head: [['No.', 'Aktivitas', 'Waktu']],
      body: workSequence.map((step, idx) => [idx + 1, step.activity, step.time || '-']),
    });
  }

  // ── PAGE NUMBERS ON ALL PAGES ──
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    const footerLineY = pageHeight - 14;
    const footerTextY = pageHeight - 9.5;

    doc.setDrawColor(...borderLine);
    doc.setLineWidth(0.2);
    doc.line(marginX, footerLineY, pageWidth - marginX, footerLineY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...inkMuted);
    doc.text(`Jobsheet — ${String(project.title).trim()}`, marginX, footerTextY);
    doc.text(`Halaman ${i} dari ${totalPages}`, pageWidth - marginX, footerTextY, {
      align: 'right',
    });
  }

  doc.save(buildJobsheetFilename(project.title));
}
