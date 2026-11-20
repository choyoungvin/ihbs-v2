// supabase/migrations/*.sql + supabase/tests/rls_test.sql → docs/SUPABASE_SCHEMA.md
// SQL 을 고친 뒤 `npm run docs:schema` 로 문서를 다시 만든다.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const mig = join(root, "supabase", "migrations");
const files = readdirSync(mig).filter((f) => f.endsWith(".sql")).sort();
const intro = readFileSync(join(root, "supabase", "SCHEMA_INTRO.md"), "utf8");

let out = intro.trimEnd() + "\n\n";
files.forEach((f, i) => {
  out += `## ${i + 1}. \`${f}\`\n\n\`\`\`sql\n${readFileSync(join(mig, f), "utf8").trimEnd()}\n\`\`\`\n\n`;
});
out += `## ${files.length + 1}. RLS 검증 테스트 (\`supabase/tests/rls_test.sql\`)\n\n`;
out += "마이그레이션을 모두 실행한 뒤 아래 SQL 전체를 실행한다. 마지막이 `rollback` 이라 데이터가 남지 않는다. ";
out += "`ALL RLS TESTS PASSED` 가 보이면 통과, `FAIL: ...` 오류가 나면 해당 항목이 잘못된 것이다.\n\n";
out += `\`\`\`sql\n${readFileSync(join(root, "supabase", "tests", "rls_test.sql"), "utf8").trimEnd()}\n\`\`\`\n`;
writeFileSync(join(root, "docs", "SUPABASE_SCHEMA.md"), out);
console.log("docs/SUPABASE_SCHEMA.md written");
