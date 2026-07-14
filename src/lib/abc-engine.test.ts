import { describe, expect, it } from "vitest";

import {
  ANTECEDENTS,
  CONSEQUENCES,
  analyzeAbcLogs,
  getInterventionRecommendation,
  inferBehaviorFunction,
} from "./abc-engine";

describe("inferBehaviorFunction", () => {
  it("Gorevden_Muaf_Tutulma sonucunu Escape işlevine bağlar (yüksek güven)", () => {
    const result = inferBehaviorFunction("Zor_Gorev_Verilmesi", "Gorevden_Muaf_Tutulma");
    expect(result.primary).toContain("Escape");
    expect(result.confidence).toBe(0.9);
  });

  it("Somut_Nesne_Verilmesi sonucunu Tangible işlevine bağlar", () => {
    const result = inferBehaviorFunction("Isteginin_Reddedilmesi", "Somut_Nesne_Verilmesi");
    expect(result.primary).toContain("Tangible");
  });

  it("Ilgi_Gosterilmesi ve Sozlu_Uyari her ikisi de Attention işlevine bağlanır", () => {
    expect(inferBehaviorFunction("Akran_Etkilesimi", "Ilgi_Gosterilmesi").primary).toContain("Attention");
    expect(inferBehaviorFunction("Akran_Etkilesimi", "Sozlu_Uyari").primary).toContain("Attention");
  });

  it("consequence eşleşmezse antecedent'e göre fallback yapar", () => {
    const result = inferBehaviorFunction("Gurultulu_Ortam", "Gormezden_Gelinme");
    expect(result.primary).toContain("Sensory");
    expect(result.confidence).toBe(0.75);
  });

  it("hiçbir kural eşleşmezse belirsiz sonucu döndürür", () => {
    const result = inferBehaviorFunction("bilinmeyen_tag", "Gormezden_Gelinme");
    expect(result.primary).toContain("BELİRSİZ");
    expect(result.confidence).toBe(0.5);
  });
});

describe("getInterventionRecommendation", () => {
  it("her işlev için bir öneri metni döndürür", () => {
    expect(getInterventionRecommendation("GÖREVDEN KAÇMA (Escape)")).toContain("mola");
    expect(getInterventionRecommendation("İLGİ / DİKKAT ÇEKME (Attention)")).toContain("pekiştir");
    expect(getInterventionRecommendation("DUYUSAL RAHATLAMA (Sensory)")).toContain("duyusal");
    expect(getInterventionRecommendation("SOMUT NESNE / ETKİNLİK ELDE ETME (Tangible)")).toContain("pekiştireç");
    expect(getInterventionRecommendation("BİRDEN FAZLA İŞLEV / BELİRSİZ")).toContain("önleyici");
  });
});

describe("analyzeAbcLogs", () => {
  it("kayıt yokken 'veri yetersiz' özetini döndürür", () => {
    const result = analyzeAbcLogs("Sınıftan Kaçma", []);
    expect(result.totalCount).toBe(0);
    expect(result.primaryFunction).toBe("Veri Yetersiz");
  });

  it("hiç etiketlenmemiş kayıt varken 'yorumlama bekleniyor' döndürür", () => {
    const result = analyzeAbcLogs("Sınıftan Kaçma", [
      { durationSeconds: 30, frequency: 1, antecedentTag: null, consequenceTag: null },
      { durationSeconds: 10, frequency: 1, antecedentTag: null, consequenceTag: null },
    ]);
    expect(result.totalCount).toBe(2);
    expect(result.labeledCount).toBe(0);
    expect(result.avgDuration).toBe(20);
    expect(result.primaryFunction).toBe("Yorumlama Bekleniyor");
  });

  it("etiketlenmiş kayıtlardan baskın işlevi ve rapor metnini üretir", () => {
    const result = analyzeAbcLogs("Sınıftan Kaçma", [
      { durationSeconds: 0, frequency: 1, antecedentTag: "Yonerge_Verilmesi", consequenceTag: "Duyusal_Rahatlama" },
    ]);
    expect(result.totalCount).toBe(1);
    expect(result.labeledCount).toBe(1);
    expect(result.primaryFunction).toContain("Sensory");
    expect(result.confidenceScore).toBeGreaterThan(0);
    expect(result.reportText).toContain("Sınıftan Kaçma");
    expect(result.reportText).toContain("UDA");
  });

  it("en sık geçen antecedent/consequence çiftini baz alır", () => {
    const result = analyzeAbcLogs("Test Davranışı", [
      { durationSeconds: 0, frequency: 1, antecedentTag: "Zor_Gorev_Verilmesi", consequenceTag: "Gorevden_Muaf_Tutulma" },
      { durationSeconds: 0, frequency: 1, antecedentTag: "Zor_Gorev_Verilmesi", consequenceTag: "Gorevden_Muaf_Tutulma" },
      { durationSeconds: 0, frequency: 1, antecedentTag: "Akran_Etkilesimi", consequenceTag: "Ilgi_Gosterilmesi" },
    ]);
    expect(result.labeledCount).toBe(3);
    expect(result.primaryFunction).toContain("Escape");
  });
});

describe("ANTECEDENTS / CONSEQUENCES katalogları", () => {
  it("her etiket benzersizdir ve bir görünen ada sahiptir", () => {
    const antecedentTags = ANTECEDENTS.map((a) => a.tag);
    const consequenceTags = CONSEQUENCES.map((c) => c.tag);
    expect(new Set(antecedentTags).size).toBe(antecedentTags.length);
    expect(new Set(consequenceTags).size).toBe(consequenceTags.length);
    for (const item of [...ANTECEDENTS, ...CONSEQUENCES]) {
      expect(item.displayName.length).toBeGreaterThan(0);
    }
  });
});
