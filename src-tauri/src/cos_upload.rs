use hmac::{Hmac, Mac};
use sha1::{Digest, Sha1};
use std::time::{SystemTime, UNIX_EPOCH};
use serde::{Deserialize, Serialize};

type HmacSha1 = Hmac<Sha1>;

#[derive(Debug, Serialize, Deserialize)]
pub struct CosConfig {
    pub secret_id: String,
    pub secret_key: String,
    pub bucket: String,
    pub region: String,
    pub domain: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct UploadResult {
    pub url: String,
    pub key: String,
}

/// 上传文件到腾讯云 COS
pub async fn upload_file_to_cos(
    file_data: Vec<u8>,
    file_name: String,
    folder: String,
    config: CosConfig,
) -> Result<UploadResult, String> {
    // 生成文件key
    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|e| e.to_string())?
        .as_millis();

    let random: String = (0..6)
        .map(|_| format!("{:x}", rand::random::<u8>() % 16))
        .collect();

    let ext = std::path::Path::new(&file_name)
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("bin");

    let key = format!("{}/{}_{}.{}", folder, timestamp, random, ext);

    // 构建上传 URL
    let host = format!("{}.cos.{}.myqcloud.com", config.bucket, config.region);
    let url = format!("https://{}/{}", host, key);

    // 生成上传签名（Authorization header）
    let authorization = generate_upload_authorization(&key, &host, &config)?;

    // 创建 HTTP 客户端
    let client = reqwest::Client::new();

    // 上传文件（带签名）
    let response = client
        .put(&url)
        .header("Host", &host)
        .header("Authorization", authorization)
        .body(file_data)
        .send()
        .await
        .map_err(|e| format!("上传失败: {}", e))?;

    if !response.status().is_success() {
        let status = response.status();
        let body = response.text().await.unwrap_or_default();
        return Err(format!("上传失败，状态码: {} {}\n响应: {}", status, status.canonical_reason().unwrap_or(""), body));
    }

    // 生成访问签名 URL
    let signed_url = generate_signed_url(&key, &host, &config)?;

    Ok(UploadResult {
        url: signed_url,
        key,
    })
}

/// 生成上传请求的 Authorization header
fn generate_upload_authorization(key: &str, host: &str, config: &CosConfig) -> Result<String, String> {
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|e| e.to_string())?
        .as_secs();

    let expire_time = now + 3600; // 1小时有效期
    let key_time = format!("{};{}", now, expire_time);

    // 1. 计算 SignKey
    let mut mac = HmacSha1::new_from_slice(config.secret_key.as_bytes())
        .map_err(|e| e.to_string())?;
    mac.update(key_time.as_bytes());
    let sign_key = hex::encode(mac.finalize().into_bytes());

    // 2. 构造 HttpString（PUT 请求）
    let http_method = "put";
    let http_uri = format!("/{}", key);
    let http_parameters = "";
    let http_headers = format!("host={}", host);
    let http_string = format!("{}\n{}\n{}\n{}\n", http_method, http_uri, http_parameters, http_headers);

    // 3. 计算 StringToSign
    let mut hasher = Sha1::new();
    hasher.update(http_string.as_bytes());
    let http_string_sha1 = hex::encode(hasher.finalize());
    let string_to_sign = format!("sha1\n{}\n{}\n", key_time, http_string_sha1);

    // 4. 计算签名
    let mut mac = HmacSha1::new_from_slice(sign_key.as_bytes())
        .map_err(|e| e.to_string())?;
    mac.update(string_to_sign.as_bytes());
    let signature = hex::encode(mac.finalize().into_bytes());

    // 5. 构造 Authorization header
    let authorization = format!(
        "q-sign-algorithm=sha1&q-ak={}&q-sign-time={}&q-key-time={}&q-header-list=host&q-url-param-list=&q-signature={}",
        config.secret_id, key_time, key_time, signature
    );

    Ok(authorization)
}

/// 生成腾讯云 COS 签名 URL
fn generate_signed_url(key: &str, host: &str, config: &CosConfig) -> Result<String, String> {
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|e| e.to_string())?
        .as_secs();

    let expire_time = now + 24 * 3600; // 24小时有效期
    let key_time = format!("{};{}", now, expire_time);

    // 1. 计算 SignKey
    let mut mac = HmacSha1::new_from_slice(config.secret_key.as_bytes())
        .map_err(|e| e.to_string())?;
    mac.update(key_time.as_bytes());
    let sign_key = hex::encode(mac.finalize().into_bytes());

    // 2. 构造 HttpString
    let http_method = "get";
    let http_uri = format!("/{}", key);
    let http_parameters = "";
    let http_headers = format!("host={}", host);
    let http_string = format!("{}\n{}\n{}\n{}\n", http_method, http_uri, http_parameters, http_headers);

    // 3. 计算 StringToSign
    let mut hasher = Sha1::new();
    hasher.update(http_string.as_bytes());
    let http_string_sha1 = hex::encode(hasher.finalize());
    let string_to_sign = format!("sha1\n{}\n{}\n", key_time, http_string_sha1);

    // 4. 计算签名
    let mut mac = HmacSha1::new_from_slice(sign_key.as_bytes())
        .map_err(|e| e.to_string())?;
    mac.update(string_to_sign.as_bytes());
    let signature = hex::encode(mac.finalize().into_bytes());

    // 5. 构造签名参数
    let sign_value = format!(
        "q-sign-algorithm=sha1&q-ak={}&q-sign-time={}&q-key-time={}&q-header-list=host&q-url-param-list=&q-signature={}",
        config.secret_id, key_time, key_time, signature
    );

    // 6. URL 编码并拼接
    let encoded_sign = urlencoding::encode(&sign_value);

    // 使用自定义域名或默认域名
    let base_url = if let Some(domain) = &config.domain {
        format!("https://{}/{}", domain.trim_start_matches("https://").trim_start_matches("http://"), key)
    } else {
        format!("https://{}/{}", host, key)
    };

    Ok(format!("{}?sign={}", base_url, encoded_sign))
}

/// 获取图片并转换为 Base64
pub async fn fetch_image_base64(url: String) -> Result<String, String> {
    // 1. 下载图片
    let response = reqwest::get(&url)
        .await
        .map_err(|e| format!("下载图片失败: {}", e))?;

    if !response.status().is_success() {
        return Err(format!("下载图片失败，状态码: {}", response.status()));
    }

    let headers = response.headers().clone();
    let content_type = headers
        .get("content-type")
        .and_then(|v| v.to_str().ok())
        .unwrap_or("image/png");

    let bytes = response
        .bytes()
        .await
        .map_err(|e| format!("读取图片数据失败: {}", e))?;

    // 2. 转换为 Base64
    use base64::{Engine as _, engine::general_purpose};
    let base64_string = general_purpose::STANDARD.encode(&bytes);

    // 3. 返回 Data URL
    Ok(format!("data:{};base64,{}", content_type, base64_string))
}
