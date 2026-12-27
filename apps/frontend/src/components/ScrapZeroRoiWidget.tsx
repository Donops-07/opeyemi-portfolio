import React, { useMemo, useState } from "react";

/**
 * Strictly local ROI estimator scoped exclusively to the ScrapZero case study.
 * Never shown globally when visitors are browsing other projects or services.
 */
export const ScrapZeroRoiWidget: React.FC = () => {
  const [monthlySpendK, setMonthlySpendK] = useState<number>(6500);

  const roi = useMemo(() => {
    const annualSpend = monthlySpendK * 1000 * 12;
    const ASSUMED_REDUCTION = 0.15;
    const saved = Math.round(annualSpend * ASSUMED_REDUCTION);
    return {
      ngn: `₦${(saved / 1_000_000).toFixed(1)}M`,
      usd: `~$${Math.round(saved / 1550).toLocaleString()}`,
    };
  }, [monthlySpendK]);

  return (
    <div className="scrapzero-roi-box">
      <div className="scrapzero-roi-head">
        <label htmlFor="scrapzero-roi-slider" className="mono">
          ILLUSTRATIVE GLASS OFFCUT ESTIMATE (15% ASSUMED REDUCTION) · MONTHLY MATERIAL SPEND:{" "}
          <strong>₦{(monthlySpendK / 1000).toFixed(1)}M</strong>
        </label>
        <div className="scrapzero-roi-figure">
          <strong>{roi.ngn}</strong>
          <span className="mono">{roi.usd} / YR (ILLUSTRATIVE)</span>
        </div>
      </div>
      <input
        id="scrapzero-roi-slider"
        type="range"
        min={1500}
        max={20000}
        step={500}
        value={monthlySpendK}
        onChange={(e) => setMonthlySpendK(Number(e.target.value))}
      />
    </div>
  );
};
