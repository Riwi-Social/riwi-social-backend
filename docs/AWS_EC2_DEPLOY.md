# Despliegue Backend en AWS EC2 (`HU-02`)

Esta guía documenta la puesta en marcha de `riwi-social-backend` sobre la infraestructura AWS aprovisionada en **us-east-2** (cuenta `825651620629`).

## Infraestructura AWS Aprovisionada

| Recurso | Identificador / Endpoint | Notas |
| :--- | :--- | :--- |
| **VPC** | `riwi-social-vpc` (`vpc-0d16064922ad611cc`) | Subred pública para EC2; subredes privadas para RDS |
| **EC2 API** | `riwi-social-api` (`i-0c4b10afe2bc75d7f`, EIP `3.23.119.226`) | `t3.small`, Ubuntu, IMDSv2 hop limit `2` para Docker |
| **IAM Instance Profile** | `riwi-social-ec2-profile` | `AmazonSSMManagedInstanceCore` + S3 `uploads/*` en media bucket |
| **RDS PostgreSQL** | `riwi-social-db.cf0umoe6074l.us-east-2.rds.amazonaws.com:5432` | SG `sg-00a712920f32859a6` acepta TCP `5432` solo desde EC2 SG |
| **S3 + CloudFront Media** | `riwi-social-media-825651620629` (`https://d1b3t315kgsxtf.cloudfront.net`) | OAC + lifecycle 24h en `uploads/raw/` + Lambda `riwi-social-image-optimizer` |
| **S3 + CloudFront Frontend** | `riwi-social-frontend-825651620629` (`https://d2knrbcxxb8zjj.cloudfront.net`) | OAC + SPA fallback 403/404 → `/index.html` |

## Variables en EC2 (`/opt/riwi-social-backend/.env`)

```env
PORT=3000
CORS_ORIGIN=https://d2knrbcxxb8zjj.cloudfront.net
JWT_SECRET=<secreto-fuerte-generado>

DOMAIN_NAME=<subdominio-apuntando-a-3.23.119.226>
CERTBOT_EMAIL=<correo-devops>

DB_HOST=riwi-social-db.cf0umoe6074l.us-east-2.rds.amazonaws.com
DB_PORT=5432
DB_USERNAME=<db-user>
DB_PASSWORD=<db-password>
DB_NAME=riwi_social
DB_SSL=true
DB_LOGGING=false

AWS_REGION=us-east-2
AWS_S3_BUCKET=riwi-social-media-825651620629
STORAGE_PUBLIC_CDN_URL=https://d1b3t315kgsxtf.cloudfront.net
STORAGE_LOCAL_SHARP_FALLBACK=false
```

> **Nota:** Dejar `AWS_ACCESS_KEY_ID` y `AWS_SECRET_ACCESS_KEY` sin definir en EC2 para que el SDK use el IAM Instance Profile vía IMDSv2.

## Arranque Inicial y Emisión TLS (Let's Encrypt)

1. Clonar en `/opt/riwi-social-backend` y crear `.env`.
2. Levantar la pila base (Nginx iniciará en HTTP hasta que exista el certificado):
   ```bash
   docker compose up -d --build
   ```
3. Ejecutar migraciones compiladas y seeds iniciales:
   ```bash
   docker compose run --rm api npm run migration:run:prod
   docker compose run --rm api npm run seed:prod
   ```
4. Emitir el certificado TLS con Certbot (requiere un dominio DNS apuntando a `3.23.119.226`):
   ```bash
   docker compose run --rm --entrypoint certbot certbot certonly \
     --webroot -w /var/www/certbot \
     -d "$DOMAIN_NAME" --email "$CERTBOT_EMAIL" \
     --agree-tos --no-eff-email
   docker compose restart nginx
   ```

## Desarrollo Local con Docker

Para levantar solo PostgreSQL localmente sin Nginx/Certbot:

```bash
docker compose --profile local up -d db
```
