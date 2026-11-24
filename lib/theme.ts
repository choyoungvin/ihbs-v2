// manifest / 브라우저 테마색용. app/globals.css 의 --brand-primary 와 같은 값으로 유지.
export const BRAND_PRIMARY = "#233988";
export const BACKGROUND = "#ffffff";
// 아이콘을 다시 만들면(npm run logo) 1 올린다: 주소가 바뀌어 브라우저·폰이 옛 아이콘을 계속 쓰지 않는다
export const ICON_VERSION = "2";

/** "교육방송국" → "인하공업전문대학 교육방송국". 설정에 학교 이름까지 적혀 있으면 두 번 붙이지 않는다 */
export function stationFullName(name: string | null | undefined): string {
  const n = name?.trim() || "교육방송국 IHBS";
  return n.startsWith("인하공업전문대학") ? n : `인하공업전문대학 ${n}`;
}
