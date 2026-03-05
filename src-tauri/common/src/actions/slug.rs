use regex_macro::regex;
use unicode_normalization::UnicodeNormalization;

pub fn slugify(input: &str) -> String {
    // 1. Normalize to decomposed form (é → e + ́)
    let normalized = input.nfkd().filter(|c| c.is_ascii()).collect::<String>();

    // 2. Lowercase
    let lower = normalized.to_lowercase();

    // 3. Replace non-alphanumeric with hyphen
    let re = regex!(r"[^a-z0-9]+");
    let mut slug = re.replace_all(&lower, "-").to_string();

    // 4. Trim hyphens
    slug = slug.trim_matches('-').to_string();

    // 5. Fallback
    if slug.is_empty() {
        "action".to_string()
    } else {
        slug
    }
}
