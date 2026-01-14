from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser
import pandas as pd
import os
import requests
from django.conf import settings

# Global variable to track the active data in memory
# This ensures data is NOT stored on disk and persists only for the session.
ACTIVE_DF = None
ACTIVE_FILENAME = 'realestate_data.csv'

class UploadView(APIView):
    parser_classes = (MultiPartParser, FormParser)

    def post(self, request, *args, **kwargs):
        if 'file' not in request.data:
            return Response({'error': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)

        file_obj = request.data['file']
        file_name = file_obj.name
        
        # Validate extension
        if not (file_name.endswith('.csv') or file_name.endswith('.xlsx')):
            return Response({'error': 'Invalid file type. Please upload .csv or .xlsx'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Load directly into memory without saving to disk
            global ACTIVE_DF, ACTIVE_FILENAME
            
            if file_name.endswith('.csv'):
                ACTIVE_DF = pd.read_csv(file_obj)
            else:
                ACTIVE_DF = pd.read_excel(file_obj)
                
            ACTIVE_FILENAME = file_name
            
            return Response({'message': f'File {file_name} processed successfully. Analysis is ready.'}, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            return Response({'error': f'Failed to process file: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class AnalyzeView(APIView):
    def post(self, request):
        try:
            query = request.data.get('query', '')
            if not query:
                return Response({'error': 'Query is required'}, status=status.HTTP_400_BAD_REQUEST)

            # Access global data
            global ACTIVE_DF, ACTIVE_FILENAME
            
            df = None
            
            # Use uploaded data if exists in memory
            if ACTIVE_DF is not None:
                df = ACTIVE_DF.copy()
            else:
                # Fallback to default file on disk
                file_path = os.path.join(settings.BASE_DIR, 'data', 'realestate_data.csv')
                if os.path.exists(file_path):
                    if file_path.endswith('.csv'):
                        df = pd.read_csv(file_path)
                    else:
                        df = pd.read_excel(file_path)
                else:
                    return Response({'error': 'Default data file not found.'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

            # Clean column names (strip whitespace)
            df.columns = df.columns.str.strip()
            
            # Map columns to expected format (Best Effort)
            column_mapping = {}
            used_cols = set()
            
            # Helper to find column
            def find_col(keywords):
                for col in df.columns:
                    if col in used_cols: continue
                    col_lower = col.lower()
                    for kw in keywords:
                        if kw in col_lower:
                            used_cols.add(col)
                            return col
                return None

            # Priority mapping
            loc_col = find_col(['final location', 'location', 'city', 'area'])
            if loc_col: column_mapping[loc_col] = 'Locality'
            
            year_col = find_col(['year', 'date'])
            if year_col: column_mapping[year_col] = 'Year'
            
            price_col = find_col(['weighted average rate', 'price', 'rate', 'amount'])
            if price_col: column_mapping[price_col] = 'Price_Per_SqFt'
            
            demand_col = find_col(['total sold', 'sold', 'demand', 'units'])
            if demand_col: column_mapping[demand_col] = 'Demand_Index'
            
            std_df = df.copy()
            std_df.rename(columns=column_mapping, inplace=True)
            
            # Calculate Growth Rate if possible
            try:
                if 'Price_Per_SqFt' in std_df.columns and 'Locality' in std_df.columns and 'Year' in std_df.columns:
                    if 'Growth_Rate' not in std_df.columns:
                        std_df.sort_values(by=['Locality', 'Year'], inplace=True)
                        std_df['Growth_Rate'] = std_df.groupby('Locality')['Price_Per_SqFt'].pct_change() * 100
                        std_df['Growth_Rate'] = std_df['Growth_Rate'].fillna(0)
            except Exception as gr_e:
                print(f"DEBUG: Growth Rate calculation failed: {gr_e}")

            except Exception as e:
                return Response({'error': f'Failed to load data: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

            # Clean string data (strip whitespace from values)
            obj_cols = std_df.select_dtypes(include=['object']).columns
            for col in obj_cols:
                std_df[col] = std_df[col].apply(lambda x: x.strip() if isinstance(x, str) else x)

            # Extraction Logic
            target_locality = None
            
            # If we have a Locality column, try to filter
            if 'Locality' in std_df.columns:
                localities = std_df['Locality'].unique()
                # Sort by length descending to match longer names first
                localities = sorted([l for l in localities if isinstance(l, str)], key=len, reverse=True)
                
                print(f"DEBUG: Query: '{query}'")
                print(f"DEBUG: Available Localities: {localities[:10]}") # Print first 10

                for loc in localities:
                    loc_clean = loc.lower().strip()
                    query_clean = query.lower().strip()
                    
                    # 1. Direct match: "Wakad" in "Analyze Wakad"
                    if loc_clean in query_clean:
                        target_locality = loc
                        print(f"DEBUG: Match found (Direct): {loc}")
                        break
                    
                    # 2. Partial match: "Wakad" from "Wakad, Pune" in "Analyze Wakad"
                    # Split locality by comma or space
                    parts = [p.strip() for p in loc_clean.replace(',', ' ').split() if len(p.strip()) > 3] # Ignore short words
                    for part in parts:
                        if part in query_clean:
                            target_locality = loc
                            print(f"DEBUG: Match found (Partial '{part}'): {loc}")
                            break
                    
                    if target_locality: break
            
            filtered_df = std_df
            if target_locality:
                filtered_df = std_df[std_df['Locality'] == target_locality]
            else:
                print("DEBUG: No locality matched. Returning full dataset.")
            
            # Prepare Chart Data
            chart_labels = []
            price_values = []
            demand_values = []
            
            if 'Year' in filtered_df.columns:
                try:
                    # Price Trend
                    if 'Price_Per_SqFt' in filtered_df.columns:
                        price_trend = filtered_df.groupby('Year')['Price_Per_SqFt'].mean().reset_index()
                        chart_labels = price_trend['Year'].astype(str).tolist()
                        price_values = price_trend['Price_Per_SqFt'].tolist()
                    
                    # Demand Trend
                    if 'Demand_Index' in filtered_df.columns:
                        # Ensure Demand is numeric
                        filtered_df['Demand_Index'] = pd.to_numeric(filtered_df['Demand_Index'], errors='coerce').fillna(0)
                        demand_trend = filtered_df.groupby('Year')['Demand_Index'].sum().reset_index()
                        # Align with labels if needed, but for now assuming same years exist
                        # Better to merge?
                        # Let's simple re-group by year for both to ensure alignment
                        agg_df = filtered_df.groupby('Year').agg({
                            'Price_Per_SqFt': 'mean',
                            'Demand_Index': 'sum'
                        }).reset_index()
                        
                        chart_labels = agg_df['Year'].astype(str).tolist()
                        price_values = agg_df['Price_Per_SqFt'].tolist()
                        demand_values = agg_df['Demand_Index'].tolist()
                        
                        # Growth Rate (Recalculate or extract if available)
                        # Since we aggregated by Year, let's recalculate specific to this view
                        # Or checking if 'Growth_Rate' is in filtered_df.
                        # Ideally, Growth Rate is per year.
                        growth_values = []
                        if 'Growth_Rate' in filtered_df.columns:
                            # Growth rate is usually year-over-year. 
                            # If we aggregate, mean growth rate might be misleading, but for single locality it's fine.
                            growth_trend = filtered_df.groupby('Year')['Growth_Rate'].mean().reset_index()
                            growth_values = growth_trend['Growth_Rate'].tolist()

                except Exception as chart_e:
                    print(f"DEBUG: Chart data prep failed: {chart_e}")
                    pass

            # Prepare Table Data
            table_data = filtered_df.fillna('').to_dict(orient='records')

            # Generate Summary using OpenRouter LLM (Using User's Key)
            table_data = filtered_df.fillna('').to_dict(orient='records')

            # Generate Summary using OpenRouter LLM
            OPENROUTER_API_KEY = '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'
            
            data_context = filtered_df.to_string(index=False)
            if len(data_context) > 10000:
                data_context = data_context[:10000] + "...(truncated)"

            prompt = f"""
            You are a real estate analyst. Analyze the following data (which might be filtered based on user query) and answer: "{query}".
            
            Data:
            {data_context}
            
            Provide a concise, professional summary (max 3 sentences) highlighting key insights.
            """

            summary = "Analysis unavailable."
            try:
                print(f"DEBUG: Sending request to LLM with file: {ACTIVE_FILENAME}")
                response = requests.post(
                    url="https://openrouter.ai/api/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                        "Content-Type": "application/json",
                        "HTTP-Referer": "http://localhost:5173", 
                    },
                    json={
                        "model": "openai/gpt-3.5-turbo",
                        "messages": [
                            {"role": "user", "content": prompt}
                        ]
                    }
                )
                
                if response.status_code == 200:
                    llm_data = response.json()
                    summary = llm_data['choices'][0]['message']['content']
                else:
                    summary = f"Analysis failed. (LLM Error: {response.status_code})"
                    print(f"LLM Error: {response.text}")

            except Exception as e:
                summary = f"Analysis failed. (Error: {str(e)})"
                print(f"LLM Exception: {e}")

            return Response({
                'summary': summary,
                'chartData': {
                    'labels': chart_labels,
                    'price': price_values,
                    'demand': demand_values,
                    'growth': growth_values
                },
                'tableData': table_data,
                'debug_info': {
                    'columns': list(std_df.columns),
                    'query': query,
                    'target_locality': target_locality,
                    'active_file': ACTIVE_FILENAME
                }
            })
        except Exception as global_e:
            import traceback
            traceback.print_exc()
            return Response({'error': f'Server Error: {str(global_e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
