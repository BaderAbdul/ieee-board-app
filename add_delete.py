import re

with open('src/app/projects/details/page.tsx', 'r') as f:
    content = f.read()

# 1. Imports
content = content.replace(
    "import { ArrowRight, Plus, FileText, CheckCircle, Star, Upload, Clock, AlertCircle, ArrowLeftRight } from 'lucide-react';",
    "import { ArrowRight, Plus, FileText, CheckCircle, Star, Upload, Clock, AlertCircle, ArrowLeftRight, Trash2 } from 'lucide-react';"
)

content = content.replace(
    "import { Modal, AddHandoffModal, SubmitDeliverableModal } from '@/components/Modals';",
    "import { Modal, AddHandoffModal, SubmitDeliverableModal, ConfirmDeleteModal } from '@/components/Modals';"
)

# 2. Hooks
content = content.replace(
    "const { projectTasks, addProjectTask, updateProjectTask } = useProjectTasks(projectId);",
    "const { projectTasks, addProjectTask, updateProjectTask, deleteProjectTask } = useProjectTasks(projectId);"
)

# 3. State
content = content.replace(
    "const [reviewTaskId, setReviewTaskId] = useState<string | null>(null);",
    "const [reviewTaskId, setReviewTaskId] = useState<string | null>(null);\n  const [taskToDelete, setTaskToDelete] = useState<{id: string, title: string} | null>(null);"
)

# 4. Table cell for actions
old_actions = """                        {isManager && task.status === 'Review' && (
                          <button onClick={() => setReviewTaskId(task.id)} className="text-sm font-bold text-green-600 hover:text-green-700 flex items-center gap-1 bg-green-50 px-3 py-1.5 rounded-lg transition-colors">
                            <CheckCircle className="w-4 h-4" /> اعتماد وتقييم
                          </button>
                        )}
                      </div>"""

new_actions = """                        {isManager && task.status === 'Review' && (
                          <button onClick={() => setReviewTaskId(task.id)} className="text-sm font-bold text-green-600 hover:text-green-700 flex items-center gap-1 bg-green-50 px-3 py-1.5 rounded-lg transition-colors">
                            <CheckCircle className="w-4 h-4" /> اعتماد
                          </button>
                        )}
                        
                        {isManager && (
                          <button onClick={() => setTaskToDelete({ id: task.id, title: task.title })} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="حذف التسليمة">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>"""

content = content.replace(old_actions, new_actions)

# 5. Confirm Delete Modal at the bottom
old_bottom = """      <AddHandoffModal isOpen={isHandoffModalOpen} onClose={() => setIsHandoffModalOpen(false)} onSubmit={handleAddHandoff} />"""
new_bottom = """      <AddHandoffModal isOpen={isHandoffModalOpen} onClose={() => setIsHandoffModalOpen(false)} onSubmit={handleAddHandoff} />
      
      <ConfirmDeleteModal 
        isOpen={!!taskToDelete} 
        onClose={() => setTaskToDelete(null)} 
        onConfirm={async () => {
          if (taskToDelete) await deleteProjectTask(taskToDelete.id);
        }} 
        itemName={taskToDelete?.title || ''} 
      />"""

content = content.replace(old_bottom, new_bottom)


with open('src/app/projects/details/page.tsx', 'w') as f:
    f.write(content)

print("Add delete script executed.")
