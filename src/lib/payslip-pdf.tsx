import {
  Document,
  Page,
  renderToBuffer,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { SALARY_TYPE_LABEL } from "@/lib/constants";
import { formatDateId } from "@/lib/date";
import { formatRupiah } from "@/lib/format";
import type { PublicPayslipData } from "@/lib/public-payslip";

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#1c1917",
    backgroundColor: "#ffffff",
  },
  header: {
    borderBottomWidth: 1.5,
    borderBottomColor: "#292524",
    paddingBottom: 12,
    marginBottom: 16,
  },
  companyName: {
    fontSize: 14,
    fontFamily: "Helvetica-Bold",
    color: "#92400e",
    marginBottom: 4,
  },
  title: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 1,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 10,
    color: "#57534e",
  },
  section: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    backgroundColor: "#f5f5f4",
    paddingVertical: 5,
    paddingHorizontal: 8,
    marginBottom: 6,
    color: "#292524",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: "#e7e5e4",
  },
  rowLabel: {
    color: "#44403c",
    maxWidth: "65%",
  },
  rowValue: {
    fontFamily: "Helvetica-Bold",
    textAlign: "right",
  },
  totalBox: {
    marginTop: 8,
    padding: 12,
    backgroundColor: "#fafaf9",
    borderWidth: 1,
    borderColor: "#d6d3d1",
    borderRadius: 4,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    color: "#1c1917",
  },
  totalValue: {
    fontSize: 14,
    fontFamily: "Helvetica-Bold",
    color: "#1c1917",
  },
  footer: {
    marginTop: 28,
    paddingTop: 10,
    borderTopWidth: 0.5,
    borderTopColor: "#d6d3d1",
    fontSize: 9,
    color: "#78716c",
    textAlign: "center",
  },
});

export function PayslipPdfDocument({ slip }: { slip: PublicPayslipData }) {
  const salaryLabel = SALARY_TYPE_LABEL[slip.salaryType] ?? slip.salaryType;

  return (
    <Document title={`Slip Gaji - ${slip.employeeName} - ${slip.periodName}`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.companyName}>{slip.companyName}</Text>
          <Text style={styles.title}>SLIP GAJI</Text>
          <Text style={styles.subtitle}>
            Periode: {slip.periodName} ({formatDateId(slip.startDate)} s.d.{" "}
            {formatDateId(slip.endDate)})
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Identitas Karyawan</Text>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Nama Karyawan</Text>
            <Text style={styles.rowValue}>{slip.employeeName}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Tipe Gaji</Text>
            <Text style={styles.rowValue}>{salaryLabel}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Jumlah Hari Hadir</Text>
            <Text style={styles.rowValue}>{slip.totalPresentDays} hari</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pendapatan</Text>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Gaji Pokok</Text>
            <Text style={styles.rowValue}>{formatRupiah(slip.basePay)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>
              Tunjangan Harian ({slip.totalPresentDays} hari)
            </Text>
            <Text style={styles.rowValue}>
              {formatRupiah(slip.totalAllowance)}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Lembur (Disetujui)</Text>
            <Text style={styles.rowValue}>
              {formatRupiah(slip.totalOvertimePay)}
            </Text>
          </View>
          {slip.earningItems.map((item) => (
            <View key={item.id} style={styles.row}>
              <Text style={styles.rowLabel}>{item.label}</Text>
              <Text style={styles.rowValue}>{formatRupiah(item.amount)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Potongan</Text>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Potongan Keterlambatan</Text>
            <Text style={styles.rowValue}>
              {formatRupiah(slip.totalLateDeduction)}
            </Text>
          </View>
          {slip.deductionItems.map((item) => (
            <View key={item.id} style={styles.row}>
              <Text style={styles.rowLabel}>{item.label}</Text>
              <Text style={styles.rowValue}>{formatRupiah(item.amount)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.totalBox}>
          <Text style={styles.totalLabel}>Gaji Bersih (Take Home Pay)</Text>
          <Text style={styles.totalValue}>{formatRupiah(slip.netPay)}</Text>
        </View>

        <Text style={styles.footer}>
          Dokumen ini dibuat otomatis oleh AbsenKafe.
        </Text>
      </Page>
    </Document>
  );
}

export async function renderPayslipPdfBuffer(
  slip: PublicPayslipData
): Promise<Buffer> {
  return renderToBuffer(<PayslipPdfDocument slip={slip} />);
}
