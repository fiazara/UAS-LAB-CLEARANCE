
pipeline {
    agent any

    environment {
        APP_URL = 'http://localhost:8081/health'
        COMPOSE_PROJECT_NAME = 'uas-lab-clearance'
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
                echo 'Memeriksa Docker dan Compose'

                bat '''
                    where docker
                    where docker-compose
                    docker --version
                    docker-compose version
                    docker info
                '''
            }
        }

        stage('Build') {
            steps {
                echo 'Membangun Docker image'

                bat 'docker-compose build'
            }
        }

        stage('Deploy') {
            steps {
                echo 'Deploy aplikasi Lab Clearance'

                bat 'docker-compose up -d'
            }
        }

        stage('Health Check') {
            steps {
                echo 'Memeriksa kesehatan backend'

                bat '''
                    powershell -NoProfile -Command "$response = Invoke-WebRequest -Uri $env:APP_URL -UseBasicParsing; if ($response.StatusCode -ne 200) { exit 1 }; Write-Host 'Backend sehat'"
                '''
            }
        }

        stage('Stress Test') {
            steps {
                echo 'Menjalankan stress test k6'

                bat 'k6 run tests/stress_test.js'
            }
        }
    }

    post {
        success {
            echo 'CI/CD berhasil!'
        }

        failure {
            echo 'CI/CD gagal. Periksa Console Output.'
        }

        always {
            echo 'Pipeline selesai.'
        }
    }
}
