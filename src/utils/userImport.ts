const columns = {
    Name: "name", "User ID": "email", Password: "password", Role: "role",
    "Mobile Number": "mobileNo", Rank: "rank", "Police Station": "policeStation",
} as const;

export async function readUserWorkbook(file: File) {
    if (!/\.xlsx$/i.test(file.name) || file.size > 2 * 1024 * 1024) {
        throw new Error("Choose an .xlsx workbook smaller than 2 MB.");
    }
    const XLSX = await import("xlsx");
    const workbook = XLSX.read(await file.arrayBuffer(), { sheets: "Users" });
    const sheet = workbook.Sheets.Users;
    if (!sheet?.["!ref"]) throw new Error("Use the Users sheet in the downloaded template.");
    const range = XLSX.utils.decode_range(sheet["!ref"]);
    if (range.e.r > 100 || range.e.c >= Object.keys(columns).length) {
        throw new Error("Use the template columns and rows 2–101.");
    }
    const fields = Object.keys(columns) as (keyof typeof columns)[];
    const headers = Array.from({ length: fields.length }, (_, c) => {
        const heading = sheet[XLSX.utils.encode_cell({ r: 0, c })]?.v;
        return heading === "Email" ? "User ID" : heading;
    });
    if (!fields.every(field => headers.includes(field))) throw new Error("Restore the column headings from the template.");
    const users = [];
    for (let r = 1; r <= range.e.r; r++) {
        const values: Record<string, string> = {};
        for (const heading of fields) {
            const cell = sheet[XLSX.utils.encode_cell({ r, c: headers.indexOf(heading) })];
            if (cell?.f || cell?.t === "e") throw new Error(`Row ${r + 1}: Enter a value in ${heading} instead of a formula or error.`);
            if (heading === "Password" && cell?.v != null && typeof cell.v !== "string") {
                throw new Error(`Row ${r + 1}: Enter the password as text to preserve it exactly.`);
            }
            const value = String(cell?.w ?? cell?.v ?? "");
            values[columns[heading]] = heading === "Password" ? String(cell?.v ?? "") : value.trim();
        }
        if (Object.values(values).some(Boolean)) users.push({ ...values, role: values.role.toLowerCase(), row: r + 1 });
    }
    if (!users.length) throw new Error("Enter at least one user on the Users sheet.");
    return users;
}
