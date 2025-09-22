provider "aws" {
  region = "us-east-1"
}

########################
# Networking
########################
resource "aws_vpc" "main" {
  cidr_block = "10.0.0.0/16"
}

resource "aws_subnet" "public" {
  vpc_id                  = aws_vpc.main.id
  cidr_block              = "10.0.1.0/24"
  availability_zone       = "us-east-1a"
  map_public_ip_on_launch = true
}

resource "aws_subnet" "public2" {
  vpc_id                  = aws_vpc.main.id
  cidr_block              = "10.0.3.0/24"
  availability_zone       = "us-east-1b"
  map_public_ip_on_launch = true
}

resource "aws_subnet" "private" {
  vpc_id            = aws_vpc.main.id
  cidr_block        = "10.0.2.0/24"
  availability_zone = "us-east-1a"
}

resource "aws_subnet" "private2" {
  vpc_id            = aws_vpc.main.id
  cidr_block        = "10.0.4.0/24"
  availability_zone = "us-east-1b"
}

resource "aws_internet_gateway" "igw" {
  vpc_id = aws_vpc.main.id
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id
}

resource "aws_route" "public_internet_access" {
  route_table_id         = aws_route_table.public.id
  destination_cidr_block = "0.0.0.0/0"
  gateway_id             = aws_internet_gateway.igw.id
}

resource "aws_route_table_association" "public_assoc" {
  subnet_id      = aws_subnet.public.id
  route_table_id = aws_route_table.public.id
}

########################
# ECS Cluster
########################
resource "aws_ecs_cluster" "main" {
  name = "adiviname-cluster"
}

########################
# Security Groups
########################
resource "aws_security_group" "alb_sg" {
  vpc_id = aws_vpc.main.id
  ingress {
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  ingress {
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_security_group" "backend_sg" {
  vpc_id = aws_vpc.main.id
  ingress {
    from_port       = 3000
    to_port         = 3000
    protocol        = "tcp"
    security_groups = [aws_security_group.alb_sg.id]
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_security_group" "db_sg" {
  vpc_id = aws_vpc.main.id
  ingress {
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.backend_sg.id]
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_security_group" "redis_sg" {
  vpc_id = aws_vpc.main.id
  ingress {
    from_port       = 6379
    to_port         = 6379
    protocol        = "tcp"
    security_groups = [aws_security_group.backend_sg.id]
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_security_group" "frontend_sg" {
  vpc_id = aws_vpc.main.id

  ingress {
    from_port       = 80
    to_port         = 80
    protocol        = "tcp"
    security_groups = [aws_security_group.alb_sg.id]
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}


########################
# Certificate
########################
data "aws_acm_certificate" "adiviname" {
  domain   = "adiviname.cloud"
  statuses = ["ISSUED"]
  most_recent = true
}


########################
# Frontend
########################


resource "aws_cloudwatch_log_group" "frontend" {
  name              = "/ecs/adiviname-frontend"
  retention_in_days = 7
}

resource "aws_lb_target_group" "frontend" {
  name        = "adiviname-frontend-tg"
  port        = 80
  protocol    = "HTTP"
  vpc_id      = aws_vpc.main.id
  target_type = "ip"

  health_check {
    path                = "/"
    interval            = 30
    timeout             = 5
    healthy_threshold   = 2
    unhealthy_threshold = 2
  }
}

resource "aws_ecs_task_definition" "frontend" {
  family                   = "adiviname-frontend"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = "256"
  memory                   = "512"

  execution_role_arn = "arn:aws:iam::490590770798:role/LabRole"
  task_role_arn      = "arn:aws:iam::490590770798:role/LabRole"

  container_definitions = jsonencode([
    {
      name  = "frontend"
      image = "490590770798.dkr.ecr.us-east-1.amazonaws.com/adiviname-frontend:latest"
      portMappings = [{
        containerPort = 80,
        hostPort      = 80,
        protocol      = "tcp"
      }]
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          awslogs-group         = aws_cloudwatch_log_group.frontend.name
          awslogs-region        = "us-east-1"
          awslogs-stream-prefix = "ecs"
        }
      }
      environment = [
        { name = "STATIC_BACKEND_URL", value = "https://api.adiviname.cloud" }
      ]
      # If you prefer to pull secrets from Secrets Manager, you can use `secrets` block like in backend
    }
  ])
}

resource "aws_ecs_service" "frontend" {
  name            = "adiviname-frontend-service"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.frontend.arn
  desired_count   = 1
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = [aws_subnet.public.id, aws_subnet.public2.id] # public so tasks get public IPs
    security_groups  = [aws_security_group.frontend_sg.id] # create frontend_sg ideally — see note below
    assign_public_ip = true
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.frontend.arn
    container_name   = "frontend"
    container_port   = 80
  }

  depends_on = [aws_lb_listener.https]
}



########################
# Redis
########################
resource "aws_elasticache_subnet_group" "redis" {
  name       = "adiviname-redis-subnet-group"
  subnet_ids = [aws_subnet.private.id, aws_subnet.private2.id]
}

resource "aws_elasticache_cluster" "redis" {
  cluster_id         = "adiviname-redis"
  engine             = "redis"
  node_type          = "cache.t2.micro"
  num_cache_nodes    = 1
  subnet_group_name  = aws_elasticache_subnet_group.redis.name
  security_group_ids = [aws_security_group.redis_sg.id]
}

########################
# RDS
########################
resource "random_password" "db_password" {
  length           = 16
  special          = true
  override_special = "!#$%^&*()-_=+[]{}|;:,.<>?" # exclude / @ " and space
}

resource "aws_db_subnet_group" "postgres" {
  name       = "adiviname-db-subnet-group"
  subnet_ids = [aws_subnet.private.id, aws_subnet.private2.id] # two AZs
}

resource "aws_db_instance" "postgres" {
  identifier             = "adiviname-postgres"
  engine                 = "postgres"
  instance_class         = "db.t3.micro"
  allocated_storage      = 20
  db_name                = "adiviname"
  username               = "appuser"
  password               = random_password.db_password.result
  vpc_security_group_ids = [aws_security_group.db_sg.id]
  db_subnet_group_name   = aws_db_subnet_group.postgres.name
  skip_final_snapshot    = true
}

########################
# ALB (single subnet)
########################
resource "aws_lb" "backend" {
  name               = "adiviname-backend-alb"
  load_balancer_type = "application"
  subnets            = [aws_subnet.public.id, aws_subnet.public2.id] # two AZs
  security_groups    = [aws_security_group.alb_sg.id]
}

resource "aws_lb_target_group" "backend" {
  name        = "adiviname-backend-tg"
  port        = 3000
  protocol    = "HTTP"
  vpc_id      = aws_vpc.main.id
  target_type = "ip" # <-- required for awsvpc/Fargate

  health_check {
    path                = "/health"
    interval            = 30
    timeout             = 5
    healthy_threshold   = 2
    unhealthy_threshold = 2
  }
}

resource "aws_lb_listener" "http" {
  load_balancer_arn = aws_lb.backend.arn
  port              = 80
  protocol          = "HTTP"

  default_action {
    type = "redirect"
    redirect {
      port        = "443"
      protocol    = "HTTPS"
      status_code = "HTTP_301"
    }
  }
}

resource "aws_lb_listener" "https" {
  load_balancer_arn = aws_lb.backend.arn
  port              = 443
  protocol          = "HTTPS"
  ssl_policy        = "ELBSecurityPolicy-2016-08"
  certificate_arn   = data.aws_acm_certificate.adiviname.arn

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.backend.arn
  }
}

resource "aws_lb_listener_rule" "api_rule" {
  listener_arn = aws_lb_listener.https.arn
  priority     = 10

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.backend.arn
  }

  condition {
    host_header {
      values = ["api.adiviname.cloud"]
    }
  }
}

resource "aws_lb_listener_rule" "frontend_rule" {
  listener_arn = aws_lb_listener.https.arn
  priority     = 20

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.frontend.arn
  }

  condition {
    host_header {
      values = ["adiviname.cloud", "www.adiviname.cloud"]
    }
  }
}


########################
# Internal Secrets (Terraform managed)
########################
resource "aws_secretsmanager_secret" "internal_secrets" {
  name = "adiviname-internal-secrets-v7"
}

resource "aws_secretsmanager_secret_version" "internal_secrets" {
  secret_id = aws_secretsmanager_secret.internal_secrets.id
  secret_string = jsonencode({
    PORT        = "3000"
    BACKEND_URL = "https://api.adiviname.cloud"
    CLIENT_URL  = "https://www.adiviname.cloud"
    PG_HOST     = aws_db_instance.postgres.address
    PG_PORT     = "5432"
    PG_DB_NAME  = aws_db_instance.postgres.db_name
    PG_USER     = aws_db_instance.postgres.username
    PG_PASSWORD = random_password.db_password.result
    REDIS_HOST = aws_elasticache_cluster.redis.cache_nodes[0].address
    REDIS_PORT  = "6379"
    NODE_ENV   = "production"
    # add other internal secrets as needed
  })
}

########################
# External Secrets (manually created)
########################
# Reference existing secrets by ARN or name
data "aws_secretsmanager_secret" "external_secrets" {
  name = "adiviname-external-secrets-v7"
}

########################
# CloudWatch Logs
########################
resource "aws_cloudwatch_log_group" "backend" {
  name              = "/ecs/adiviname-backend"
  retention_in_days = 7
}

########################
# ECS Task Definition
########################
resource "aws_ecs_task_definition" "backend" {
  family                   = "adiviname-backend"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = "512"
  memory                   = "1024"

  execution_role_arn = "arn:aws:iam::490590770798:role/LabRole"
  task_role_arn      = "arn:aws:iam::490590770798:role/LabRole"


  container_definitions = jsonencode([
    {
      name  = "backend"
      image = "490590770798.dkr.ecr.us-east-1.amazonaws.com/adiviname-backend:latest"
      portMappings = [{
        containerPort = 3000,
        hostPort      = 3000,
        protocol      = "tcp"
      }]
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          awslogs-group         = aws_cloudwatch_log_group.backend.name
          awslogs-region        = "us-east-1"
          awslogs-stream-prefix = "ecs"
        }
      }
      secrets = [
        {
          name      = "PORT"
          valueFrom = "${aws_secretsmanager_secret.internal_secrets.arn}:PORT::"
        },
        {
          name      = "BACKEND_URL"
          valueFrom = "${aws_secretsmanager_secret.internal_secrets.arn}:BACKEND_URL::"
        },
        {
          name      = "CLIENT_URL"
          valueFrom = "${aws_secretsmanager_secret.internal_secrets.arn}:CLIENT_URL::"
        },
        {
          name      = "PG_HOST"
          valueFrom = "${aws_secretsmanager_secret.internal_secrets.arn}:PG_HOST::"
        },
        {
          name      = "PG_PORT"
          valueFrom = "${aws_secretsmanager_secret.internal_secrets.arn}:PG_PORT::"
        },
        {
          name      = "PG_DB_NAME"
          valueFrom = "${aws_secretsmanager_secret.internal_secrets.arn}:PG_DB_NAME::"
        },
        {
          name      = "PG_USER"
          valueFrom = "${aws_secretsmanager_secret.internal_secrets.arn}:PG_USER::"
        },
        {
          name      = "PG_PASSWORD"
          valueFrom = "${aws_secretsmanager_secret.internal_secrets.arn}:PG_PASSWORD::"
        },
        {
          name      = "REDIS_HOST"
          valueFrom = "${aws_secretsmanager_secret.internal_secrets.arn}:REDIS_HOST::"
        },
        {
          name      = "REDIS_PORT"
          valueFrom = "${aws_secretsmanager_secret.internal_secrets.arn}:REDIS_PORT::"
        },
        {
          name      = "NODE_ENV"
          valueFrom = "${aws_secretsmanager_secret.internal_secrets.arn}:NODE_ENV::"
        },
        {
          name      = "GOOGLE_CLIENT_ID"
          valueFrom = "${data.aws_secretsmanager_secret.external_secrets.arn}:GOOGLE_CLIENT_ID::"
        },
        {
          name      = "GOOGLE_CLIENT_SECRET"
          valueFrom = "${data.aws_secretsmanager_secret.external_secrets.arn}:GOOGLE_CLIENT_SECRET::"
        },
        {
          name      = "JWT_SECRET"
          valueFrom = "${data.aws_secretsmanager_secret.external_secrets.arn}:JWT_SECRET::"
        },
        {
          name      = "GEMINI_API_KEY"
          valueFrom = "${data.aws_secretsmanager_secret.external_secrets.arn}:GEMINI_API_KEY::"
        }
      ]
    }
  ])

}

resource "aws_ecs_service" "backend" {
  name            = "adiviname-backend-service"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.backend.arn
  desired_count   = 1
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = [aws_subnet.public.id]
    security_groups  = [aws_security_group.backend_sg.id]
    assign_public_ip = true
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.backend.arn
    container_name   = "backend"
    container_port   = 3000
  }

  depends_on = [aws_lb_listener.http]
}

########################
# Outputs
########################


output "alb_url" {
  value = aws_lb.backend.dns_name
}



# If you get "secret scheduled for deletion", restore it in AWS Console or wait for deletion to finish.
