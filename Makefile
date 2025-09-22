ECR_REPO_BACK = $(shell aws ecr describe-repositories --repository-names adiviname-backend --query 'repositories[0].repositoryUri' --output text)
ECR_REPO_FRONT  = $(shell aws ecr describe-repositories --repository-names adiviname-frontend --query 'repositories[0].repositoryUri' --output text)


# ----------------------------
# Build
# ----------------------------
build-backend:
	cd backend && npm install && npm run build

build-frontend:
	cd frontend && npm install && npm run build

build: build-backend build-frontend

# ----------------------------
# ECR / Docker BACKEND
# ----------------------------
ecr-init:
	aws ecr describe-repositories --repository-names adiviname-backend >/dev/null 2>&1 || \
	aws ecr create-repository --repository-name adiviname-backend

ecr-login-back:
	aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin $(ECR_REPO_BACK)

ecr-login-front:
	aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin $(ECR_REPO_FRONT)

docker-build:
	docker build -t adiviname-backend ./backend

docker-push: ecr-init docker-build ecr-login-back docker-push-frontend
	docker tag adiviname-backend:latest $(ECR_REPO_BACK):latest
	docker push $(ECR_REPO_BACK):latest

# ----------------------------
# ECR / Docker FRONTEND
# ----------------------------
docker-build-frontend:
	docker build -t adiviname-frontend ./frontend

docker-push-frontend: ecr-init-front docker-build-frontend ecr-login-front
	docker tag adiviname-frontend:latest $(ECR_REPO_FRONT):latest
	docker push $(ECR_REPO_FRONT):latest

ecr-init-front:
	aws ecr describe-repositories --repository-names adiviname-frontend >/dev/null 2>&1 || \
	aws ecr create-repository --repository-name adiviname-frontend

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

destroy:
	cd infra && terraform destroy -auto-approve
