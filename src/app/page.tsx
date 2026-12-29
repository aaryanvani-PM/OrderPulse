import { OrderPulseDashboard } from "@/components/OrderPulseDashboard";
import { runPipelineTrace } from "@/lib/pipeline-engine";

export default function HomePage() {
  const initialTrace = runPipelineTrace("wms-sku-mismatch", undefined, undefined, {
    traceId: "trc_init88412",
    executedAt: "2026-12-29T19:14:22.000Z",
  });
  return <OrderPulseDashboard initialTrace={initialTrace} />;
}
