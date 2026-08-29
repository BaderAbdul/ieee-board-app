import re

with open('src/app/projects/details/page.tsx', 'r') as f:
    content = f.read()

# 1. Imports
content = content.replace("import { Modal, AddHandoffModal } from '@/components/Modals';", "import { Modal, AddHandoffModal, SubmitDeliverableModal } from '@/components/Modals';")
content = content.replace("useProjectTasks, useProjectHandoffs, useUsers, useDepartments } from '@/lib/hooks';", "useProjectTasks, useProjectHandoffs, useUsers, useDepartments, useTasks } from '@/lib/hooks';")

# 2. Hooks and States
content = content.replace("const { departments } = useDepartments();", "const { departments } = useDepartments();\n  const { addTask } = useTasks();")

content = content.replace(
    "const [taskFormData, setTaskFormData] = useState<{ title: string, departmentIds: string[], deadline: string }>({ title: '', departmentIds: [], deadline: '' });",
    "const [taskFormData, setTaskFormData] = useState<{ title: string, departmentIds: string[], deadline: string, autoCreateTask: boolean }>({ title: '', departmentIds: [], deadline: '', autoCreateTask: false });"
)

content = content.replace("setTaskFormData({ title: '', departmentIds: [], deadline: '' });", "setTaskFormData({ title: '', departmentIds: [], deadline: '', autoCreateTask: false });")

# 3. handleAddTask
old_handle_add = """  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addProjectTask({
        ...taskFormData,
        projectId,
        status: 'To Do',
        createdByEmail: user?.email || '',
        createdByName: user?.displayName || 'Unknown',
      });
      toast.success('تم إضافة التسليمة بنجاح');
      setIsTaskModalOpen(false);
      setTaskFormData({ title: '', departmentIds: [], deadline: '', autoCreateTask: false });
    } catch (error) {
      toast.error('حدث خطأ أثناء الإضافة');
    }
  };"""

new_handle_add = """  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let linkedTaskId = undefined;
      
      if (taskFormData.autoCreateTask) {
        linkedTaskId = await addTask({
          title: `تسليمة مشروع: ${project.title} - ${taskFormData.title}`,
          projectId: projectId,
          departmentIds: taskFormData.departmentIds,
          status: 'To Do',
          priority: 'Medium',
          createdByEmail: user?.email || '',
          createdByName: user?.displayName || 'Unknown',
        });
      }

      await addProjectTask({
        title: taskFormData.title,
        departmentIds: taskFormData.departmentIds,
        deadline: taskFormData.deadline,
        projectId,
        linkedTaskId,
        status: 'To Do',
        createdByEmail: user?.email || '',
        createdByName: user?.displayName || 'Unknown',
      });
      toast.success('تم إضافة التسليمة بنجاح' + (taskFormData.autoCreateTask ? ' وتم إنشاء مهمة مرتبطة في لوحة المهام' : ''));
      setIsTaskModalOpen(false);
      setTaskFormData({ title: '', departmentIds: [], deadline: '', autoCreateTask: false });
    } catch (error) {
      toast.error('حدث خطأ أثناء الإضافة');
    }
  };"""

content = content.replace(old_handle_add, new_handle_add)

# 4. Remove handleFileUpload and handleLinkSubmit, add handleDeliverableSubmit
old_handlers_pattern = re.compile(r'  const handleFileUpload = async.*?setFileLinkInput\(\'\'\);\n    \} catch \(error\) \{\n      toast\.error\(\'حدث خطأ أثناء حفظ الرابط\'\);\n    \}\n  \};\n', re.DOTALL)

new_handler = """  const handleDeliverableSubmit = async (data: any) => {
    if (!submitDeliverableTaskId) return;
    setIsSubmittingDeliverable(true);
    try {
      let finalFileUrl = data.linkUrl;
      
      if (data.submissionType === 'file' && data.file) {
        finalFileUrl = await uploadFile(data.file, `projects/${projectId}/tasks/${submitDeliverableTaskId}`);
      }

      await updateProjectTask(submitDeliverableTaskId, {
        submissionType: data.submissionType,
        linkUrl: data.linkUrl,
        submissionText: data.submissionText,
        fileUrl: finalFileUrl,
        status: 'Review',
        actualDeliveryDate: new Date().toISOString()
      });
      toast.success('تم التسليم وهو الآن بانتظار الاعتماد 🚀');
      setSubmitDeliverableTaskId(null);
    } catch (error) {
      toast.error('حدث خطأ أثناء التسليم');
    }
    setIsSubmittingDeliverable(false);
  };
"""

content = re.sub(old_handlers_pattern, new_handler, content)

# 5. Modals and state replacements
content = content.replace("const [uploadingTaskId, setUploadingTaskId] = useState<string | null>(null);\n  const [submitLinkTaskId, setSubmitLinkTaskId] = useState<string | null>(null);\n  const [fileLinkInput, setFileLinkInput] = useState('');", 
                          "const [submitDeliverableTaskId, setSubmitDeliverableTaskId] = useState<string | null>(null);\n  const [isSubmittingDeliverable, setIsSubmittingDeliverable] = useState(false);")


# In the table, replace the old buttons with the new submit button
old_td_actions = """                        {task.status !== 'Done' && (
                          <button 
                            onClick={() => {
                              setSubmitLinkTaskId(task.id);
                              setFileLinkInput(task.fileUrl || '');
                            }} 
                            className="text-sm font-bold text-[#00629B] hover:text-[#005180] flex items-center gap-1 bg-blue-50 px-3 py-1.5 rounded-lg transition-colors"
                          >
                            <Upload className="w-4 h-4" />
                            {task.fileUrl ? 'تعديل الرابط' : 'إرفاق رابط (Drive)'}
                          </button>
                        )}"""

new_td_actions = """                        {task.status !== 'Done' && (
                          <button 
                            onClick={() => {
                              setSubmitDeliverableTaskId(task.id);
                            }} 
                            className="text-sm font-bold text-white hover:bg-[#005180] flex items-center gap-1 bg-[#00629B] shadow-sm px-4 py-2 rounded-lg transition-all hover:scale-105"
                          >
                            <Upload className="w-4 h-4" />
                            تسليم العمل
                          </button>
                        )}"""

content = content.replace(old_td_actions, new_td_actions)

# Update Link Submission Modal -> SubmitDeliverableModal
old_modal = """      {/* Link Submission Modal */}
      <Modal isOpen={!!submitLinkTaskId} onClose={() => { setSubmitLinkTaskId(null); setFileLinkInput(''); }} title="إرفاق رابط التسليمة (Google Drive)">
        <form onSubmit={handleLinkSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">رابط الملف / مجلد Google Drive / Canva</label>
            <input 
              required 
              type="url" 
              className="w-full min-h-[44px] px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B] outline-none ltr text-left" 
              placeholder="https://drive.google.com/..."
              value={fileLinkInput} 
              onChange={e => setFileLinkInput(e.target.value)} 
            />
            <p className="text-xs text-slate-500 mt-1">تأكد من اختيار صلاحية "أي شخص لديه الرابط يمكنه العرض" في Google Drive.</p>
          </div>
          <button type="submit" className="w-full bg-[#00629B] text-white py-3 rounded-lg font-bold hover:bg-[#005180] transition-colors mt-4">
            حفظ الرابط وإرسال للمراجعة
          </button>
        </form>
      </Modal>"""

new_modal = """      <SubmitDeliverableModal 
        isOpen={!!submitDeliverableTaskId} 
        onClose={() => setSubmitDeliverableTaskId(null)} 
        onSubmit={handleDeliverableSubmit} 
        isSubmitting={isSubmittingDeliverable} 
      />"""

content = content.replace(old_modal, new_modal)

# Update the task.title cell to show if it is linked
old_title_cell = "<td className=\"px-6 py-4 font-semibold text-slate-800\">{task.title}</td>"
new_title_cell = """<td className="px-6 py-4 font-semibold text-slate-800">
                      <div>{task.title}</div>
                      {task.linkedTaskId && (
                        <div className="flex items-center gap-1 mt-1 text-xs text-[#00629B]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#00629B]"></span>
                          <span>مرتبط بمهمة في الأقسام</span>
                        </div>
                      )}
                    </td>"""

content = content.replace(old_title_cell, new_title_cell)

# Update Add Task Modal to add the autoCreateTask checkbox
old_add_task_form_end = """          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">الموعد النهائي</label>
            <input required type="date" className="w-full min-h-[44px] px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B] outline-none" 
              value={taskFormData.deadline} onChange={e => setTaskFormData({...taskFormData, deadline: e.target.value})} />
          </div>
          <button type="submit" className="w-full bg-[#00629B] text-white py-3 rounded-lg font-bold hover:bg-[#005180] transition-colors mt-4">
            حفظ التسليمة
          </button>"""

new_add_task_form_end = """          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">الموعد النهائي</label>
            <input required type="date" className="w-full min-h-[44px] px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B] outline-none" 
              value={taskFormData.deadline} onChange={e => setTaskFormData({...taskFormData, deadline: e.target.value})} />
          </div>
          
          <label className="flex items-center gap-2 mt-4 cursor-pointer p-3 bg-blue-50 border border-blue-100 rounded-lg transition-colors hover:bg-blue-100">
            <input 
              type="checkbox" 
              className="w-5 h-5 text-[#00629B] rounded focus:ring-[#00629B]" 
              checked={taskFormData.autoCreateTask} 
              onChange={e => setTaskFormData({...taskFormData, autoCreateTask: e.target.checked})} 
            />
            <span className="text-sm font-bold text-[#00629B]">
              توليد مهمة تلقائياً في جداول الأقسام المحددة
            </span>
          </label>

          <button type="submit" className="w-full bg-[#00629B] text-white py-3 rounded-lg font-bold hover:bg-[#005180] transition-colors mt-4">
            حفظ التسليمة
          </button>"""

content = content.replace(old_add_task_form_end, new_add_task_form_end)

with open('src/app/projects/details/page.tsx', 'w') as f:
    f.write(content)

print("Update script executed.")
