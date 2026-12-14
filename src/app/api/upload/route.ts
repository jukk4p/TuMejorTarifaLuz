import { NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { verifyIdToken } from "@/lib/adminAuth";

const r2Client = new S3Client({
    region: "auto",
    endpoint: process.env.R2_ENDPOINT || `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID || "",
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || "",
    },
});

export async function POST(request: Request) {
    const caller = await verifyIdToken(request);
    if (!caller) {
        return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    try {
        const formData = await request.formData();
        const file = formData.get("file") as File;
        const folder = (formData.get("folder") as string) || "";
        // El userId nunca se toma de lo que mande el cliente: antes el campo
        // "userId" del formulario se usaba tal cual, así que cualquiera podía
        // subir un fichero a la carpeta de otro usuario con solo cambiar ese
        // campo. Se deriva siempre del token verificado (mismo orden de
        // preferencia que ya usaba el cliente: email si existe, si no uid).
        const userId = caller.email || caller.uid;

        if (!file) {
            return NextResponse.json({ error: "Falta el archivo" }, { status: 400 });
        }

        // Limite de tamaño a 5MB
        if (file.size > 5 * 1024 * 1024) {
            return NextResponse.json({ error: "El archivo excede el tamaño máximo de 5MB" }, { status: 413 });
        }

        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // Validación de Magic Bytes
        const isPDF = buffer.length > 4 && buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46; // %PDF
        const isPNG = buffer.length > 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47; // \x89PNG
        const isJPG = buffer.length > 3 && buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF; // \xFF\xD8\xFF

        if (!isPDF && !isPNG && !isJPG) {
            return NextResponse.json({ error: "Formato de archivo no válido o malicioso. Solo se permiten PDF, PNG y JPG." }, { status: 415 });
        }

        const dateStr = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

        // Sanitización profunda de la ruta para asegurar que R2 interprete los slashes como carpetas
        const cleanFolder = folder.trim().replace(/^\/+|\/+$/g, "");
        // Algunos dashboards de S3/R2 se llevan mejor con carpetas que no contienen caracteres especiales
        const cleanUserId = userId.trim().replace(/[^\w\s-]/g, "_").replace(/^\/+|\/+$/g, "");
        const cleanFileName = file.name.trim().replace(/\s+/g, "_");

        let fileName = "";
        if (cleanFolder) fileName += `${cleanFolder}/`;
        fileName += `${cleanUserId}/${dateStr}_${file.size}_${cleanFileName}`;

        // VERIFICACIÓN DE DUPLICADOS: Si ya existe en R2, no lo volvemos a subir
        try {
            const { HeadObjectCommand } = await import("@aws-sdk/client-s3");
            await r2Client.send(new HeadObjectCommand({
                Bucket: process.env.R2_BUCKET_NAME,
                Key: fileName,
            }));

            // Si no da error, es que el archivo existe
            console.log("El archivo ya existe en R2, saltando subida:", fileName);
            const existingUrl = `${process.env.R2_PUBLIC_DOMAIN || `https://${process.env.R2_BUCKET_NAME}.${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`}/${fileName}`;
            return NextResponse.json({ url: existingUrl, path: fileName, skipped: true });
        } catch (e: any) {
            if (e.name !== "NotFound") {
                console.error("Error comprobando existencia en R2:", e);
            }
        }

        await r2Client.send(
            new PutObjectCommand({
                Bucket: process.env.R2_BUCKET_NAME,
                Key: fileName,
                Body: Buffer.from(buffer),
                ContentType: file.type,
            })
        );

        const fileUrl = `${process.env.R2_PUBLIC_DOMAIN || `https://${process.env.R2_BUCKET_NAME}.${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`}/${fileName}`;

        return NextResponse.json({ url: fileUrl, path: fileName });
    } catch (error: any) {
        console.error("Error subiendo a R2:", error);
        return NextResponse.json({ error: "Error en la subida a R2", details: error.message }, { status: 500 });
    }
}
