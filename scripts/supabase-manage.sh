#!/bin/bash
# Manage Supabase instances
# Usage: ./scripts/supabase-manage.sh [start|stop|restart|status] [project_name|all]

set -e

ACTION=${1:-status}
PROJECT=${2:-all}

PROJECTS=("estousemluz" "opstop" "menurb")
SUPABASE_DIR="/opt/supabase"

if [ "$PROJECT" = "all" ]; then
    for PROJ in "${PROJECTS[@]}"; do
        echo ""
        echo "🔧 $ACTION $PROJ..."
        cd "$SUPABASE_DIR/$PROJ"
        
        case $ACTION in
            start)
                docker compose up -d
                ;;
            stop)
                docker compose down
                ;;
            restart)
                docker compose restart
                ;;
            status)
                docker compose ps
                ;;
            logs)
                docker compose logs --tail=50
                ;;
            *)
                echo "❌ Ação inválida: $ACTION"
                echo "Uso: $0 [start|stop|restart|status|logs] [project_name|all]"
                exit 1
                ;;
        esac
    done
else
    if [[ ! " ${PROJECTS[@]} " =~ " ${PROJECT} " ]]; then
        echo "❌ Projeto inválido: $PROJECT"
        echo "Projetos disponíveis: ${PROJECTS[*]}"
        exit 1
    fi
    
    echo "🔧 $ACTION $PROJECT..."
    cd "$SUPABASE_DIR/$PROJECT"
    
    case $ACTION in
        start)
            docker compose up -d
            ;;
        stop)
            docker compose down
            ;;
        restart)
            docker compose restart
            ;;
        status)
            docker compose ps
            ;;
        logs)
            docker compose logs --tail=50 -f
            ;;
        *)
            echo "❌ Ação inválida: $ACTION"
            echo "Uso: $0 [start|stop|restart|status|logs] [project_name|all]"
            exit 1
            ;;
    esac
fi

echo ""
echo "✅ Concluído!"
