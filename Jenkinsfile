
pipeline {
    agent any

    environment {
        APP_URL = 'http://localhost:8081/health'
    }

    stages {
        stage('Checkout') {
            steps {
                echo 'Mengambil source code dari GitHub'
                checkout scm
            }
        }

        stage('Docker Diagnostic') {
            steps {
                echo 'Memeriksa konfigurasi Docker pada Jenkins'

                bat '''
                    echo ===== DOCKER LOCATION =====
                    where docker

                    echo ===== DOCKER VERSION =====
                    docker --version

                    echo ===== DOCKER COMPOSE VERSION =====
                    docker compose version

                    echo ===== DOCKER INFO =====
                    docker info
                '''
            }
        }

        stage('Build') {
            steps {
                echo 'Membangun aplikasi menggunakan Docker Compose'

                bat 'docker compose build'
            }
        }

        stage('Deploy') {
            steps {
                echo 'Menjalankan aplikasi menggunakan Docker Compose'

                bat 'docker compose up -d'
            }
        }

        stage('Health Check') {
            steps {
                echo 'Memeriksa kesehatan aplikasi'

                bat '''
                    powershell -NoProfile -Command "$response = Invoke-WebRequest -Uri $env:APP_URL -UseBasicParsing; if ($response.StatusCode -ne 200) { exit 1 }; Write-Host 'Backend sehat'"
                '''
            }
        }

        stage('Stress Test') {
            steps {
                echo 'Menjalankan stress test menggunakan k6'

                bat 'k6 run tests/stress_test.js'
            }
        }
    }

    post {
        success {
            echo 'CI/CD berhasil!'
            echo 'Semua stage berhasil dijalankan.'
        }

        failure {
            echo 'CI/CD gagal. Periksa log pipeline.'
        }

        always {
            echo 'Pipeline selesai dijalankan.'
        }
    }
}
