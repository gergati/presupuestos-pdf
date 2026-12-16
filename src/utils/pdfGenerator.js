import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export function formatARS(value) {
    const num = Number(value) || 0;
    return new Intl.NumberFormat('es-AR', {
        style: 'currency',
        currency: 'ARS',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(num);
}

export function formatDateAR(isoDate) {
    if (!isoDate) return '';
    const parts = isoDate.split('-');
    if (parts.length !== 3) return isoDate;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

async function loadLogoAsPngDataUrl(logoSrc) {
    if (!logoSrc) return null;
    try {
        return await new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                try {
                    const canvas = document.createElement('canvas');
                    const size = 320;
                    canvas.width = size;
                    canvas.height = size;
                    const ctx = canvas.getContext('2d');
                    ctx.clearRect(0, 0, size, size);

                    const scale = Math.min(size / img.width, size / img.height);
                    const w = img.width * scale;
                    const h = img.height * scale;
                    const x = (size - w) / 2;
                    const y = (size - h) / 2;

                    ctx.drawImage(img, x, y, w, h);
                    resolve(canvas.toDataURL('image/png'));
                } catch {
                    resolve(null);
                }
            };
            img.onerror = () => resolve(null);
            img.src = logoSrc;
        });
    } catch {
        return null;
    }
}

export async function buildQuotePdf(data) {
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
    });

    const pageWidth = doc.internal.pageSize.getWidth(); // 210
    const pageHeight = doc.internal.pageSize.getHeight(); // 297
    const margin = 15;
    const contentWidth = pageWidth - margin * 2; // 180

    const colors = {
        black: [18, 18, 18],
        darkGray: [45, 45, 45],
        midGray: [105, 105, 105],
        lightGray: [244, 244, 245],
        borderGray: [212, 212, 216],
        accentDark: [39, 39, 42],
        white: [255, 255, 255],
    };

    // Barra superior sobria en negro
    doc.setFillColor(...colors.black);
    doc.rect(0, 0, pageWidth, 4, 'F');

    // Encabezado claro corporativo con borde definido
    const headerTop = 10;
    const headerHeight = 36;
    doc.setFillColor(...colors.white);
    doc.setDrawColor(...colors.borderGray);
    doc.setLineWidth(0.35);
    doc.roundedRect(margin, headerTop, contentWidth, headerHeight, 2.5, 2.5, 'FD');

    // Logo a la izquierda
    const logoDataUrl = await loadLogoAsPngDataUrl(data.company.logoUrl);
    let textStartX = margin + 6;
    if (logoDataUrl) {
        doc.addImage(logoDataUrl, 'PNG', margin + 5, headerTop + 4, 28, 28);
        textStartX = margin + 37;
    }

    // Nombre de empresa y bajada
    doc.setTextColor(...colors.black);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(data.company.name || 'GNG Metal', textStartX, headerTop + 11);

    doc.setTextColor(...colors.darkGray);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(
        data.company.tagline || 'Fabricación de estructuras metálicas',
        textStartX,
        headerTop + 16.5
    );

    // Datos de contacto de GMG Metal
    doc.setTextColor(...colors.midGray);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    const contactLines = [
        `WhatsApp: ${data.company.whatsapp || '-'}`,
        `Instagram: ${data.company.instagram || '-'}`,
        `Email: ${data.company.email || '-'}`,
    ];
    doc.text(contactLines, textStartX, headerTop + 22.5, { lineHeightFactor: 1.35 });

    // Bloque derecho del encabezado: PRESUPUESTO, Fecha y N°
    const rightBoxX = margin + contentWidth - 54;
    doc.setFillColor(...colors.lightGray);
    doc.setDrawColor(...colors.borderGray);
    doc.roundedRect(rightBoxX, headerTop + 4, 49, 28, 2, 2, 'FD');

    doc.setFillColor(...colors.black);
    doc.roundedRect(rightBoxX + 4, headerTop + 6, 41, 6.5, 1.5, 1.5, 'F');
    doc.setTextColor(...colors.white);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('PRESUPUESTO', rightBoxX + 24.5, headerTop + 10.3, { align: 'center' });

    doc.setTextColor(...colors.black);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(`N°: ${data.meta.quoteNumber || '0001'}`, rightBoxX + 5, headerTop + 19.5);

    doc.setTextColor(...colors.darkGray);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(
        `Fecha: ${formatDateAR(data.meta.date)}`,
        rightBoxX + 5,
        headerTop + 25.5
    );

    let y = headerTop + headerHeight + 7;

    // Bloque 2 columnas: Datos del Cliente + Datos del Trabajo
    const colGap = 6;
    const colWidth = (contentWidth - colGap) / 2;

    const clientLines = [
        `Nombre: ${data.client.name || 'A confirmar'}`,
        `Teléfono: ${data.client.phone || '-'}`,
        `Dirección: ${data.client.address || '-'}`,
    ];
    if (data.client.notes) {
        clientLines.push(`Obs.: ${data.client.notes}`);
    }

    const dimsParts = [];
    if (data.job.width) dimsParts.push(`Ancho: ${data.job.width} ${data.job.unit}`);
    if (data.job.height) dimsParts.push(`Alto: ${data.job.height} ${data.job.unit}`);
    if (data.job.depth) dimsParts.push(`Prof.: ${data.job.depth} ${data.job.unit}`);
    const dimsText = dimsParts.length > 0 ? dimsParts.join('  |  ') : 'A medida según plano';

    const jobLines = [
        `Tipo: ${data.job.type || 'Estructura metálica'}`,
        `Medidas: ${dimsText}`,
    ];
    if (data.job.description) {
        jobLines.push(`Detalle: ${data.job.description}`);
    }

    const wrappedClient = doc.splitTextToSize(clientLines.join('\n'), colWidth - 8);
    const wrappedJob = doc.splitTextToSize(jobLines.join('\n'), colWidth - 8);
    const maxLines = Math.max(wrappedClient.length, wrappedJob.length, 4);
    const boxHeight = 11 + maxLines * 4.4 + 3;

    // Caja izquierda: Cliente
    doc.setFillColor(...colors.lightGray);
    doc.setDrawColor(...colors.borderGray);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, y, colWidth, boxHeight, 2, 2, 'FD');
    doc.setFillColor(...colors.black);
    doc.rect(margin, y, 2, boxHeight, 'F');

    doc.setTextColor(...colors.black);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('DATOS DEL CLIENTE', margin + 5, y + 6.5);

    doc.setTextColor(...colors.darkGray);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.6);
    doc.text(wrappedClient, margin + 5, y + 12, { lineHeightFactor: 1.35 });

    // Caja derecha: Trabajo
    const jobBoxX = margin + colWidth + colGap;
    doc.setFillColor(...colors.lightGray);
    doc.setDrawColor(...colors.borderGray);
    doc.roundedRect(jobBoxX, y, colWidth, boxHeight, 2, 2, 'FD');
    doc.setFillColor(...colors.midGray);
    doc.rect(jobBoxX, y, 2, boxHeight, 'F');

    doc.setTextColor(...colors.black);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('DATOS DEL TRABAJO', jobBoxX + 5, y + 6.5);

    doc.setTextColor(...colors.darkGray);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.6);
    doc.text(wrappedJob, jobBoxX + 5, y + 12, { lineHeightFactor: 1.35 });

    y += boxHeight + 7;

    // Tabla de ítems con jspdf-autotable
    const tableRows = (data.items || []).map((item) => {
        const qty = Number(item.qty) || 0;
        const price = Number(item.unitPrice) || 0;
        const sub = qty * price;
        return [
            String(qty),
            item.description || 'Ítem de herrería a medida',
            formatARS(price),
            formatARS(sub),
        ];
    });

    if (tableRows.length === 0) {
        tableRows.push(['1', 'Fabricación de estructura metálica según detalle', formatARS(0), formatARS(0)]);
    }

    autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin, bottom: 26 },
        head: [['Cant.', 'Descripción', 'Precio Unitario', 'Subtotal']],
        body: tableRows,
        theme: 'grid',
        headStyles: {
            fillColor: colors.black,
            textColor: colors.white,
            fontStyle: 'bold',
            fontSize: 9,
            halign: 'left',
            cellPadding: { top: 3.2, right: 3.5, bottom: 3.2, left: 3.5 },
        },
        bodyStyles: {
            textColor: colors.darkGray,
            fontSize: 8.8,
            cellPadding: { top: 3, right: 3.5, bottom: 3, left: 3.5 },
            lineColor: colors.borderGray,
            lineWidth: 0.25,
        },
        alternateRowStyles: {
            fillColor: [250, 250, 251],
        },
        columnStyles: {
            0: { halign: 'center', cellWidth: 16, fontStyle: 'bold' },
            1: { halign: 'left', cellWidth: 'auto' },
            2: { halign: 'right', cellWidth: 34 },
            3: { halign: 'right', cellWidth: 34, fontStyle: 'bold', textColor: colors.black },
        },
    });

    y = doc.lastAutoTable.finalY + 7;

    // Verificar si queda espacio suficiente antes del pie de página
    if (y + 62 > pageHeight - 22) {
        doc.addPage();
        y = 18;
    }

    // Bloque inferior: Condiciones (izquierda) + Totales (derecha)
    const totalsWidth = 74;
    const condWidth = contentWidth - totalsWidth - 6;

    // Caja de totales a la derecha
    const totalsX = margin + condWidth + 6;
    const hasDiscount = Number(data.totals.discount) > 0;
    const totalsHeight = hasDiscount ? 34 : 27;

    doc.setFillColor(...colors.lightGray);
    doc.setDrawColor(...colors.borderGray);
    doc.roundedRect(totalsX, y, totalsWidth, totalsHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...colors.darkGray);
    doc.text('Subtotal:', totalsX + 4, y + 7);
    doc.setFont('helvetica', 'bold');
    doc.text(formatARS(data.totals.subtotal), totalsX + totalsWidth - 4, y + 7, { align: 'right' });

    let totalRowY = y + 14;
    if (hasDiscount) {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...colors.midGray);
        doc.text('Descuento:', totalsX + 4, y + 13.5);
        doc.text(`- ${formatARS(data.totals.discount)}`, totalsX + totalsWidth - 4, y + 13.5, {
            align: 'right',
        });
        totalRowY = y + 20;
    }

    // Banda negra Total Final en blanco, grises y negro
    doc.setFillColor(...colors.black);
    doc.roundedRect(totalsX, totalRowY, totalsWidth, 13, 2, 2, 'F');

    doc.setTextColor(...colors.white);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('TOTAL FINAL:', totalsX + 4, totalRowY + 8.3);

    doc.setTextColor(...colors.white);
    doc.setFontSize(11);
    doc.text(formatARS(data.totals.total), totalsX + totalsWidth - 4, totalRowY + 8.3, {
        align: 'right',
    });

    // Caja de condiciones a la izquierda
    const condLines = [
        `• Forma de pago: ${data.conditions.paymentMethod || 'Seña 50% para congelar precio, saldo contra entrega.'}`,
        `• Tiempo de entrega: ${data.conditions.deliveryTime || 'A coordinar al confirmar la seña.'}`,
        `• Validez del presupuesto: ${data.conditions.validity || '7 días corridos.'}`,
    ];
    if (data.conditions.finalNotes) {
        condLines.push(`• Observaciones: ${data.conditions.finalNotes}`);
    }

    const wrappedCond = doc.splitTextToSize(condLines.join('\n'), condWidth - 8);
    const condHeight = Math.max(totalsHeight, 12 + wrappedCond.length * 4.4);

    doc.setFillColor(...colors.white);
    doc.setDrawColor(...colors.borderGray);
    doc.roundedRect(margin, y, condWidth, condHeight, 2, 2, 'FD');

    doc.setTextColor(...colors.black);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('CONDICIONES COMERCIALES', margin + 4, y + 6.5);

    doc.setTextColor(...colors.darkGray);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.4);
    doc.text(wrappedCond, margin + 4, y + 12, { lineHeightFactor: 1.38 });

    // Pie de página en todas las hojas
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        const footerY = pageHeight - 15;

        doc.setDrawColor(...colors.black);
        doc.setLineWidth(0.5);
        doc.line(margin, footerY - 3, pageWidth - margin, footerY - 3);

        doc.setTextColor(...colors.black);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.text(data.company.footerTitle || 'GMG Metal', margin, footerY + 2.5);

        doc.setTextColor(...colors.midGray);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.text(
            data.company.footerThanks || 'Gracias por confiar en nosotros.',
            margin,
            footerY + 7
        );

        doc.setTextColor(...colors.midGray);
        doc.setFontSize(8);
        doc.text(`Página ${i} de ${totalPages}`, pageWidth - margin, footerY + 5, {
            align: 'right',
        });
    }

    return doc;
}
