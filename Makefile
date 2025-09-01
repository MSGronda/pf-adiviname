ECR_REPO = $(shell aws ecr describe-repositories --repository-names adiviname-backend --query 'repositories[0].repositoryUri' --output text)

# ----------------------------
# Build
# ----------------------------
build-backend:
	cd backend && npm install && npm run build

build-frontend:
	cd frontend && npm install && npm run build

build: build-backend build-frontend

# ----------------------------
# Deploy frontend
# ----------------------------
deploy-frontend:
	aws s3 sync frontend/dist s3://$(shell terraform -chdir=infra output -raw frontend_bucket) --delete

# ----------------------------
# ECR / Docker
# ----------------------------
ecr-init:
	aws ecr describe-repositories --repository-names adiviname-backend >/dev/null 2>&1 || \
	aws ecr create-repository --repository-name adiviname-backend

ecr-login:
	aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin $(ECR_REPO)

docker-build:
	docker build -t adiviname-backend ./backend

docker-push: ecr-init docker-build ecr-login
	docker tag adiviname-backend:latest $(ECR_REPO):latest
	docker push $(ECR_REPO):latest

# ----------------------------
# Terraform
# ----------------------------
.PHONY: infra
infra: 
	cd infra && terraform init
	cd infra && terraform apply -auto-approve
# ----------------------------
# Main deploy
# ----------------------------
deploy:   
	$(MAKE) build
	$(MAKE) docker-push
	$(MAKE) infra
	$(MAKE) deploy-frontend

destroy:
	cd infra && terraform destroy -auto-approve
