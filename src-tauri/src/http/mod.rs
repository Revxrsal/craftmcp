use once_cell::sync::Lazy;

static CLIENT: Lazy<reqwest::Client> = Lazy::new(|| reqwest::Client::new());

pub fn http_client() -> reqwest::Client {
    CLIENT.clone()
}
